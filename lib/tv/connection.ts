import { EventEmitter } from "node:events";
import { MANIFEST } from "./manifest";
import { getConfig, saveConfig } from "./store";
import { wakeOnLan } from "./wol";

export type TvStatus = "disconnected" | "connecting" | "pairing" | "connected";

export type ForegroundApp = { appId: string; title?: string };
export type Channel = { channelId: string; channelNumber: string; channelName: string };

export type TvState = {
  status: TvStatus;
  ip: string;
  name: string;
  model?: string;
  error?: string;
  volume?: number;
  muted?: boolean;
  soundOutput?: string;
  foregroundApp?: ForegroundApp;
  channel?: Channel;
  power?: string;
  lastSeen?: number;
  sleepTimerEndsAt?: number;
  /** Último resultado de "o que está passando" (identificação por imagem) */
  watching?: Record<string, unknown> & { appId?: string; at: number };
};

export type LogEntry = { t: number; level: "info" | "warn" | "error"; msg: string };

type Pending = {
  resolve: (p: Record<string, unknown>) => void;
  reject: (e: Error) => void;
  timer: NodeJS.Timeout;
};

type Message = {
  id?: string;
  type: string;
  payload?: Record<string, unknown>;
  error?: string;
};

export class TvError extends Error {
  constructor(message: string, public code = 502) {
    super(message);
  }
}

const POINTER_BUTTONS = new Set([
  "UP", "DOWN", "LEFT", "RIGHT", "ENTER", "BACK", "HOME", "MENU", "EXIT", "INFO", "DASH",
  "0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "RED", "GREEN", "YELLOW", "BLUE",
  "VOLUMEUP", "VOLUMEDOWN", "MUTE", "CHANNELUP", "CHANNELDOWN", "PLAY", "PAUSE", "STOP",
  "REWIND", "FASTFORWARD", "ASTERISK", "CC", "QMENU", "LIST", "AD", "GUIDE", "SAP",
  "3D_MODE", "SCREEN_REMOTE", "RECENT", "PROGRAM", "MYAPPS", "LIVE_ZOOM", "AUDIODESCRIPTION",
]);

export function isValidButton(name: string) {
  return POINTER_BUTTONS.has(name);
}

class TvConnection extends EventEmitter {
  private ws: WebSocket | null = null;
  private pointer: WebSocket | null = null;
  private pointerConnecting: Promise<WebSocket> | null = null;
  private pending = new Map<string, Pending>();
  private subs = new Map<string, (p: Record<string, unknown>) => void>();
  private seq = 0;
  private reconnectTimer: NodeJS.Timeout | null = null;
  private heartbeat: NodeJS.Timeout | null = null;
  private backoff = 3000;
  private connecting: Promise<void> | null = null;
  private sleepTimer: NodeJS.Timeout | null = null;
  readonly logs: LogEntry[] = [];
  state: TvState;

  constructor() {
    super();
    this.setMaxListeners(100);
    const cfg = getConfig();
    this.state = { status: "disconnected", ip: cfg.ip, name: cfg.name };
  }

  log(level: LogEntry["level"], msg: string) {
    const entry = { t: Date.now(), level, msg };
    this.logs.push(entry);
    if (this.logs.length > 500) this.logs.shift();
    this.emit("log", entry);
  }

  private setState(patch: Partial<TvState>) {
    this.state = { ...this.state, ...patch };
    this.emit("state", this.state);
  }

  /** Garante uma conexão ativa; reaproveita a tentativa em andamento. */
  ensure(timeoutMs = 8000): Promise<void> {
    if (this.state.status === "connected" && this.ws?.readyState === WebSocket.OPEN) return Promise.resolve();
    if (!this.connecting) {
      this.connecting = this.open().finally(() => {
        this.connecting = null;
      });
    }
    const pairing = this.state.status === "pairing";
    return withTimeout(this.connecting, pairing ? 65000 : timeoutMs, "A TV não respondeu. Ela está ligada e na mesma rede?");
  }

  private open(): Promise<void> {
    const cfg = getConfig();
    this.state.ip = cfg.ip;
    this.state.name = cfg.name;
    this.cleanupSocket();
    this.setState({ status: "connecting", error: undefined });

    return new Promise<void>((resolve, reject) => {
      const ws = new WebSocket(`ws://${cfg.ip}:3000`);
      this.ws = ws;
      let settled = false;
      const fail = (msg: string) => {
        if (settled) return;
        settled = true;
        clearTimeout(openTimer);
        this.setState({ status: "disconnected", error: msg });
        try { ws.close(); } catch {}
        reject(new TvError(msg, 503));
      };
      const openTimer = setTimeout(() => fail("Tempo esgotado ao conectar na TV"), 6000);

      ws.addEventListener("open", () => {
        clearTimeout(openTimer);
        const regId = this.nextId();
        ws.send(JSON.stringify({
          id: regId,
          type: "register",
          payload: { forcePairing: false, pairingType: "PROMPT", "client-key": cfg.clientKey, manifest: MANIFEST },
        }));
      });

      ws.addEventListener("message", (ev) => {
        let msg: Message;
        try { msg = JSON.parse(String(ev.data)); } catch { return; }

        if (msg.type === "response" && msg.payload?.pairingType === "PROMPT" && !settled) {
          this.setState({ status: "pairing" });
          this.log("warn", "Aguardando aceitar o pareamento na TV");
          return;
        }
        if (msg.type === "registered" && !settled) {
          settled = true;
          const key = msg.payload?.["client-key"] as string | undefined;
          if (key && key !== cfg.clientKey) saveConfig({ clientKey: key });
          this.backoff = 3000;
          this.setState({ status: "connected", error: undefined, lastSeen: Date.now() });
          this.log("info", `Conectado à TV em ${cfg.ip}`);
          this.afterConnect();
          resolve();
          return;
        }
        if (msg.type === "error" && !settled && !this.pending.has(msg.id ?? "")) {
          fail(`Pareamento recusado: ${msg.error}`);
          return;
        }
        this.handle(msg);
      });

      ws.addEventListener("error", () => fail(`Não foi possível conectar em ${cfg.ip}:3000`));
      ws.addEventListener("close", () => {
        if (this.ws !== ws) return;
        const wasConnected = this.state.status === "connected";
        this.cleanupSocket();
        this.setState({ status: "disconnected", power: wasConnected ? "Off" : this.state.power });
        if (wasConnected) this.log("warn", "Conexão com a TV encerrada");
        if (!settled) fail("Conexão encerrada pela TV");
        this.scheduleReconnect();
      });
    });
  }

  private handle(msg: Message) {
    if (!msg.id) return;
    this.state.lastSeen = Date.now();
    const sub = this.subs.get(msg.id);
    if (sub && msg.payload) sub(msg.payload);
    const p = this.pending.get(msg.id);
    if (!p) return;
    clearTimeout(p.timer);
    if (!sub) this.pending.delete(msg.id);
    if (msg.type === "error") {
      p.reject(new TvError(translateError(msg.error ?? "erro desconhecido")));
    } else if (msg.payload && msg.payload.returnValue === false) {
      p.reject(new TvError(translateError(String(msg.payload.errorText ?? msg.payload.errorCode ?? "falhou"))));
    } else {
      p.resolve(msg.payload ?? {});
    }
    if (sub) this.pending.delete(msg.id);
  }

  private nextId() {
    return `r${++this.seq}`;
  }

  async request<T = Record<string, unknown>>(uri: string, payload?: unknown, timeoutMs = 8000): Promise<T> {
    await this.ensure();
    return this.rawSend("request", uri, payload, timeoutMs) as Promise<T>;
  }

  private rawSend(type: string, uri: string, payload: unknown, timeoutMs: number, onEvent?: (p: Record<string, unknown>) => void) {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN) return Promise.reject(new TvError("TV desconectada", 503));
    const id = this.nextId();
    if (onEvent) this.subs.set(id, onEvent);
    return new Promise<Record<string, unknown>>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new TvError(`Sem resposta da TV para ${uri}`, 504));
      }, timeoutMs);
      this.pending.set(id, { resolve, reject, timer });
      ws.send(JSON.stringify({ id, type, uri, payload: payload ?? {} }));
    });
  }

  private subscribe(uri: string, cb: (p: Record<string, unknown>) => void) {
    this.rawSend("subscribe", uri, {}, 8000, cb).catch((e) => this.log("warn", `Assinatura ${uri}: ${e.message}`));
  }

  private afterConnect() {
    this.subscribe("ssap://audio/getVolume", (p) => {
      const vs = (p.volumeStatus ?? p) as Record<string, unknown>;
      if (typeof vs.volume === "number") this.setState({ volume: vs.volume, muted: Boolean(vs.muteStatus ?? vs.muted) });
    });
    this.subscribe("ssap://com.webos.applicationManager/getForegroundAppInfo", (p) => {
      if (typeof p.appId !== "string") return;
      const changed = this.state.foregroundApp?.appId !== p.appId;
      this.setState({ foregroundApp: { appId: p.appId }, ...(changed ? { watching: undefined } : {}) });
    });
    this.subscribe("ssap://com.webos.service.tvpower/power/getPowerState", (p) => {
      if (typeof p.state === "string") this.setState({ power: p.state });
    });
    this.subscribe("ssap://tv/getCurrentChannel", (p) => {
      if (typeof p.channelId === "string") {
        this.setState({
          channel: {
            channelId: p.channelId,
            channelNumber: String(p.channelNumber ?? ""),
            channelName: String(p.channelName ?? ""),
          },
        });
      }
    });
    this.subscribe("ssap://com.webos.service.apiadapter/audio/getSoundOutput", (p) => {
      if (typeof p.soundOutput === "string") this.setState({ soundOutput: p.soundOutput });
    });
    this.rawSend("request", "ssap://system/getSystemInfo", {}, 5000)
      .then((p) => this.setState({ model: String(p.modelName ?? "") }))
      .catch(() => {});
    if (!this.state.power) this.setState({ power: "Active" });

    this.heartbeat = setInterval(() => {
      this.rawSend("request", "ssap://audio/getVolume", {}, 6000).catch(() => {
        this.log("warn", "TV parou de responder");
        try { this.ws?.close(); } catch {}
      });
    }, 20000);
  }

  private cleanupSocket() {
    if (this.heartbeat) clearInterval(this.heartbeat);
    this.heartbeat = null;
    for (const [, p] of this.pending) {
      clearTimeout(p.timer);
      p.reject(new TvError("Conexão encerrada", 503));
    }
    this.pending.clear();
    this.subs.clear();
    try { this.pointer?.close(); } catch {}
    this.pointer = null;
    this.pointerConnecting = null;
    const ws = this.ws;
    this.ws = null;
    if (ws && ws.readyState <= WebSocket.OPEN) {
      try { ws.close(); } catch {}
    }
  }

  private scheduleReconnect() {
    if (this.reconnectTimer) return;
    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.ensure().catch(() => {
        this.backoff = Math.min(this.backoff * 1.6, 30000);
      });
    }, this.backoff);
  }

  /** Reinicia a conexão, por exemplo depois de trocar o IP. */
  async reconnect() {
    this.cleanupSocket();
    this.setState({ status: "disconnected" });
    await this.ensure(10000);
  }

  // ---------- Ponteiro / botões do controle ----------

  private async getPointer(): Promise<WebSocket> {
    if (this.pointer?.readyState === WebSocket.OPEN) return this.pointer;
    if (this.pointerConnecting) return this.pointerConnecting;
    this.pointerConnecting = (async () => {
      const r = await this.request<{ socketPath: string }>("ssap://com.webos.service.networkinput/getPointerInputSocket");
      const sock = new WebSocket(r.socketPath);
      await new Promise<void>((res, rej) => {
        const t = setTimeout(() => rej(new TvError("Socket do ponteiro não abriu")), 5000);
        sock.addEventListener("open", () => { clearTimeout(t); res(); });
        sock.addEventListener("error", () => { clearTimeout(t); rej(new TvError("Falha no socket do ponteiro")); });
      });
      sock.addEventListener("close", () => {
        if (this.pointer === sock) this.pointer = null;
      });
      this.pointer = sock;
      return sock;
    })().finally(() => {
      this.pointerConnecting = null;
    });
    return this.pointerConnecting;
  }

  private async pointerSend(fields: Record<string, string | number>) {
    const sock = await this.getPointer();
    const body = Object.entries(fields).map(([k, v]) => `${k}:${v}`).join("\n") + "\n\n";
    sock.send(body);
  }

  button(name: string) {
    if (!isValidButton(name)) throw new TvError(`Botão desconhecido: ${name}`, 400);
    return this.pointerSend({ type: "button", name });
  }
  move(dx: number, dy: number, drag = false) {
    return this.pointerSend({ type: "move", dx: Math.round(dx), dy: Math.round(dy), down: drag ? 1 : 0 });
  }
  click() {
    return this.pointerSend({ type: "click" });
  }
  scroll(dx: number, dy: number) {
    return this.pointerSend({ type: "scroll", dx: Math.round(dx), dy: Math.round(dy) });
  }

  // ---------- Energia ----------

  async powerOn() {
    const { mac } = getConfig();
    const targets = await wakeOnLan(mac);
    this.log("info", `Wake-on-LAN enviado para ${mac} (${targets.join(", ")})`);
    // A TV leva alguns segundos para subir a pilha de rede
    setTimeout(() => this.ensure().catch(() => {}), 4000);
    return targets;
  }

  async powerOff() {
    await this.request("ssap://system/turnOff");
    this.log("info", "TV desligada");
  }

  async screen(on: boolean) {
    const uris = on
      ? ["ssap://com.webos.service.tvpower/power/turnOnScreen", "ssap://com.webos.service.tv.power/turnOnScreen"]
      : ["ssap://com.webos.service.tvpower/power/turnOffScreen", "ssap://com.webos.service.tv.power/turnOffScreen"];
    let last: unknown;
    for (const uri of uris) {
      try {
        return await this.request(uri, { standbyMode: "active" });
      } catch (e) {
        last = e;
      }
    }
    throw last instanceof Error ? last : new TvError("Este modelo não aceita desligar só a tela");
  }

  setWatching(w: TvState["watching"]) {
    this.setState({ watching: w });
  }

  // ---------- Timer de desligamento ----------

  setSleepTimer(minutes: number | null) {
    if (this.sleepTimer) clearTimeout(this.sleepTimer);
    this.sleepTimer = null;
    if (!minutes) {
      this.setState({ sleepTimerEndsAt: undefined });
      this.log("info", "Timer de desligamento cancelado");
      return;
    }
    const ms = minutes * 60000;
    this.sleepTimer = setTimeout(() => {
      this.sleepTimer = null;
      this.setState({ sleepTimerEndsAt: undefined });
      this.powerOff().catch((e) => this.log("error", `Timer: ${e.message}`));
    }, ms);
    this.setState({ sleepTimerEndsAt: Date.now() + ms });
    this.log("info", `TV vai desligar em ${minutes} min`);
  }
}

function translateError(err: string) {
  if (/401|insufficient permissions/i.test(err)) return "A TV negou permissão para esse comando";
  if (/404|no such service|unknown method/i.test(err)) return "Este modelo de TV não tem esse recurso";
  return err;
}

function withTimeout<T>(p: Promise<T>, ms: number, msg: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new TvError(msg, 504)), ms);
    p.then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });
}

const g = globalThis as unknown as { __lgtv?: TvConnection };
export const tv: TvConnection = g.__lgtv ?? (g.__lgtv = new TvConnection());
