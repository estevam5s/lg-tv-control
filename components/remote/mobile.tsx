"use client";

import { useEffect, useRef, useState } from "react";
import {
  AppWindow, ArrowLeft, ChevronDown, ChevronUp, CircleDot, CornerDownLeft, FastForward, Gamepad2, Hand, Home, Keyboard as KeyboardIcon,
  Menu, MonitorPlay, MousePointer2, Pause, Play, Power, Rewind, Settings, Square, Volume1, Volume2, VolumeX,
} from "lucide-react";
import { useTv } from "../tv-provider";
import { useApps, useAppNames } from "../use-apps";
import { LiveView } from "../live-view";
import { WatchingCard } from "../watching-card";
import { apiFetch, cn, iconUrl } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Tab = "controle" | "touchpad" | "teclado" | "tela" | "apps";

const TABS: Array<{ id: Tab; label: string; icon: typeof Gamepad2 }> = [
  { id: "controle", label: "Controle", icon: Gamepad2 },
  { id: "touchpad", label: "Touchpad", icon: MousePointer2 },
  { id: "teclado", label: "Teclado", icon: KeyboardIcon },
  { id: "tela", label: "Tela", icon: MonitorPlay },
  { id: "apps", label: "Apps", icon: AppWindow },
];

const haptic = (ms = 10) => {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(ms);
};

/** Controle remoto em tela cheia para celular. */
export function MobileRemote() {
  const [tab, setTab] = useState<Tab>("controle");
  return (
    <div className="flex h-dvh flex-col bg-bg">
      <TopBar />
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {tab === "controle" && <ControlTab />}
        {tab === "touchpad" && <TouchpadTab />}
        {tab === "teclado" && <KeyboardTab />}
        {tab === "tela" && <ScreenTab />}
        {tab === "apps" && <AppsTab />}
      </div>
      <nav className="grid grid-cols-5 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => { haptic(6); setTab(t.id); }}
            className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px]", tab === t.id ? "text-accent" : "text-muted")}
          >
            <t.icon className="h-5 w-5" />
            {t.label}
          </button>
        ))}
      </nav>
    </div>
  );
}

function TopBar() {
  const { state, live, power } = useTv();
  const names = useAppNames();
  const on = state?.status === "connected";
  const app = state?.foregroundApp?.appId;
  const status = !live ? "Servidor offline" : on ? (app ? names[app] ?? app : "Conectada") : state?.status === "pairing" ? "Aceite o pedido na TV" : state?.status === "connecting" ? "Conectando..." : "TV desligada";
  return (
    <header className="flex items-center gap-3 border-b border-line px-4 pb-3 pt-[calc(env(safe-area-inset-top)+12px)]">
      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", on ? "bg-ok" : state?.status === "connecting" || state?.status === "pairing" ? "animate-pulse bg-warn" : "bg-dim")} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-[15px] font-semibold">{state?.name ?? "TV LG"}</div>
        <div className="truncate text-xs text-muted">
          {status}
          {on && state?.volume !== undefined && ` · vol ${state.volume}${state.muted ? " (mudo)" : ""}`}
        </div>
      </div>
      <button
        onClick={() => { haptic(20); power(on ? "off" : "on"); }}
        aria-label={on ? "Desligar a TV" : "Ligar a TV"}
        className={cn("grid h-11 w-11 place-items-center rounded-full border", on ? "border-red-900/60 bg-red-950/40 text-red-300" : "border-accent/50 bg-accent/10 text-accent")}
      >
        <Power className="h-5 w-5" />
      </button>
    </header>
  );
}

/** Botão do controle com vibração; segurar repete (útil para volume e setas). */
function RKey({ name, children, className, label, repeat = false }: { name: string; children: React.ReactNode; className?: string; label: string; repeat?: boolean }) {
  const { button } = useTv();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const stop = () => clearTimeout(timer.current);
  const press = () => {
    haptic();
    button(name);
    if (!repeat) return;
    const loop = (delay: number) => {
      timer.current = setTimeout(() => { haptic(5); button(name); loop(140); }, delay);
    };
    loop(450);
  };
  useEffect(() => stop, []);
  return (
    <button
      aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); press(); }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      className={cn("grid touch-none select-none place-items-center rounded-xl border border-line bg-raised text-fg active:scale-[0.96] active:bg-hover", className)}
    >
      {children}
    </button>
  );
}

function ControlTab() {
  const { state, call } = useTv();
  const [mode, setMode] = useState<"gestos" | "setas">("gestos");
  const [more, setMore] = useState(false);

  return (
    <div className="space-y-4 px-4 py-4">
      <div className="grid grid-cols-4 gap-2.5">
        <RKey name="BACK" label="Voltar" className="h-12"><ArrowLeft className="h-5 w-5" /></RKey>
        <RKey name="HOME" label="Início" className="h-12"><Home className="h-5 w-5" /></RKey>
        <RKey name="MENU" label="Configurações" className="h-12"><Settings className="h-5 w-5" /></RKey>
        <RKey name="QMENU" label="Menu rápido" className="h-12"><Menu className="h-5 w-5" /></RKey>
      </div>

      <div className="flex rounded-lg border border-line p-0.5 text-xs">
        {(["gestos", "setas"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={cn("flex flex-1 items-center justify-center gap-1.5 rounded-md py-1.5", mode === m ? "bg-raised text-fg" : "text-muted")}>
            {m === "gestos" ? <Hand className="h-3.5 w-3.5" /> : <CircleDot className="h-3.5 w-3.5" />}
            {m === "gestos" ? "Gestos" : "Direcional"}
          </button>
        ))}
      </div>

      {mode === "gestos" ? <GesturePad /> : <DPad />}

      <div className="grid grid-cols-[1fr_auto_1fr] gap-2.5">
        <div className="flex flex-col overflow-hidden rounded-xl border border-line">
          <RKey name="VOLUMEUP" label="Volume mais" repeat className="h-14 rounded-none border-0"><Volume2 className="h-5 w-5" /></RKey>
          <div className="border-y border-line bg-surface py-1 text-center font-mono text-[11px] text-muted">VOL {state?.volume ?? "-"}</div>
          <RKey name="VOLUMEDOWN" label="Volume menos" repeat className="h-14 rounded-none border-0"><Volume1 className="h-5 w-5" /></RKey>
        </div>
        <button
          aria-label="Mudo"
          onClick={() => { haptic(); call("ssap://audio/setMute", { mute: !state?.muted }); }}
          className={cn("w-16 rounded-xl border", state?.muted ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-raised")}
        >
          <VolumeX className="mx-auto h-5 w-5" />
        </button>
        <div className="flex flex-col overflow-hidden rounded-xl border border-line">
          <RKey name="CHANNELUP" label="Canal mais" repeat className="h-14 rounded-none border-0"><ChevronUp className="h-5 w-5" /></RKey>
          <div className="border-y border-line bg-surface py-1 text-center font-mono text-[11px] text-muted">CH {state?.channel?.channelNumber ?? "-"}</div>
          <RKey name="CHANNELDOWN" label="Canal menos" repeat className="h-14 rounded-none border-0"><ChevronDown className="h-5 w-5" /></RKey>
        </div>
      </div>

      <div className="grid grid-cols-5 gap-2">
        <RKey name="REWIND" label="Retroceder" className="h-12"><Rewind className="h-4 w-4" /></RKey>
        <RKey name="PLAY" label="Play" className="h-12"><Play className="h-4 w-4" /></RKey>
        <RKey name="PAUSE" label="Pausar" className="h-12"><Pause className="h-4 w-4" /></RKey>
        <RKey name="STOP" label="Parar" className="h-12"><Square className="h-3.5 w-3.5" /></RKey>
        <RKey name="FASTFORWARD" label="Avançar" className="h-12"><FastForward className="h-4 w-4" /></RKey>
      </div>

      <button onClick={() => setMore((m) => !m)} className="flex w-full items-center justify-center gap-1.5 py-1 text-xs text-muted">
        {more ? "Menos teclas" : "Números e teclas coloridas"} {more ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
      </button>
      {more && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((n) => <RKey key={n} name={n} label={n} className="h-12 font-mono text-lg">{n}</RKey>)}
            <RKey name="DASH" label="Traço" className="h-12 font-mono text-lg">-</RKey>
            <RKey name="0" label="0" className="h-12 font-mono text-lg">0</RKey>
            <RKey name="ENTER" label="Confirmar" className="h-12"><CornerDownLeft className="h-4 w-4" /></RKey>
          </div>
          <div className="grid grid-cols-4 gap-2">
            {[["RED", "bg-red-500"], ["GREEN", "bg-green-500"], ["YELLOW", "bg-yellow-400"], ["BLUE", "bg-blue-500"]].map(([n, c]) => (
              <RKey key={n} name={n} label={n} className="h-10"><span className={cn("h-1.5 w-8 rounded-full", c)} /></RKey>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            <RKey name="INFO" label="Info" className="h-10 text-xs">INFO</RKey>
            <RKey name="LIST" label="Lista" className="h-10 text-xs">LISTA</RKey>
            <RKey name="EXIT" label="Sair" className="h-10 text-xs">SAIR</RKey>
          </div>
        </div>
      )}
    </div>
  );
}

/** Área de gestos: deslizar = setas (segurar repete), tocar = OK, toque duplo = voltar. */
function GesturePad() {
  const { button } = useTv();
  const start = useRef<{ x: number; y: number; t: number; fired: boolean } | null>(null);
  const repeat = useRef<ReturnType<typeof setTimeout>>(undefined);
  const lastTap = useRef(0);
  const [flash, setFlash] = useState<string | null>(null);

  const fire = (name: string) => {
    haptic(name === "ENTER" ? 14 : 8);
    button(name);
    setFlash(name);
    setTimeout(() => setFlash(null), 160);
  };
  const stopRepeat = () => clearTimeout(repeat.current);
  useEffect(() => stopRepeat, []);

  const ARROW: Record<string, string> = { UP: "↑", DOWN: "↓", LEFT: "←", RIGHT: "→", ENTER: "OK", BACK: "Voltar" };

  return (
    <div
      className="relative grid h-[min(46vh,340px)] touch-none select-none place-items-center rounded-2xl border border-line bg-surface"
      onPointerDown={(e) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        start.current = { x: e.clientX, y: e.clientY, t: Date.now(), fired: false };
      }}
      onPointerMove={(e) => {
        const s = start.current;
        if (!s || s.fired) return;
        const dx = e.clientX - s.x;
        const dy = e.clientY - s.y;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
        const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "RIGHT" : "LEFT") : dy > 0 ? "DOWN" : "UP";
        s.fired = true;
        fire(dir);
        const loop = (delay: number) => { repeat.current = setTimeout(() => { fire(dir); loop(160); }, delay); };
        loop(500);
      }}
      onPointerUp={() => {
        const s = start.current;
        start.current = null;
        stopRepeat();
        if (!s || s.fired || Date.now() - s.t > 400) return;
        const now = Date.now();
        if (now - lastTap.current < 280) {
          lastTap.current = 0;
          fire("BACK");
        } else {
          lastTap.current = now;
          fire("ENTER");
        }
      }}
      onPointerCancel={() => { start.current = null; stopRepeat(); }}
    >
      <div className={cn("pointer-events-none text-center transition", flash ? "scale-110 text-accent" : "text-dim")}>
        <div className="text-3xl font-semibold">{flash ? ARROW[flash] : <Hand className="mx-auto h-8 w-8" />}</div>
        {!flash && <div className="mt-2 text-xs leading-relaxed">Deslize para navegar · toque para OK<br />toque duplo para voltar</div>}
      </div>
    </div>
  );
}

function DPad() {
  return (
    <div className="relative mx-auto aspect-square w-[min(78vw,300px)] rounded-full border border-line bg-surface">
      <RKey name="UP" label="Cima" repeat className="absolute left-1/2 top-2 h-[28%] w-[34%] -translate-x-1/2 rounded-b-xl rounded-t-[999px]"><ChevronUp className="h-7 w-7" /></RKey>
      <RKey name="DOWN" label="Baixo" repeat className="absolute bottom-2 left-1/2 h-[28%] w-[34%] -translate-x-1/2 rounded-b-[999px] rounded-t-xl"><ChevronDown className="h-7 w-7" /></RKey>
      <RKey name="LEFT" label="Esquerda" repeat className="absolute left-2 top-1/2 h-[34%] w-[28%] -translate-y-1/2 rounded-l-[999px] rounded-r-xl"><ChevronUp className="h-7 w-7 -rotate-90" /></RKey>
      <RKey name="RIGHT" label="Direita" repeat className="absolute right-2 top-1/2 h-[34%] w-[28%] -translate-y-1/2 rounded-l-xl rounded-r-[999px]"><ChevronUp className="h-7 w-7 rotate-90" /></RKey>
      <RKey name="ENTER" label="OK" className="absolute left-1/2 top-1/2 h-[32%] w-[32%] -translate-x-1/2 -translate-y-1/2 rounded-full border-accent/50 text-base font-semibold">OK</RKey>
    </div>
  );
}

function TouchpadTab() {
  const { notify, button } = useTv();
  const acc = useRef({ dx: 0, dy: 0, sx: 0, sy: 0 });
  const busy = useRef(false);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ t: number; moved: number; maxPointers: number } | null>(null);
  const [sens, setSens] = useState(2);

  const send = (json: unknown) => apiFetch("/api/tv/pointer", { json }).catch((e) => notify((e as Error).message, "error"));
  const flush = async () => {
    if (busy.current) return;
    const a = acc.current;
    if (!a.dx && !a.dy && !a.sx && !a.sy) return;
    busy.current = true;
    acc.current = { dx: 0, dy: 0, sx: 0, sy: 0 };
    if (a.dx || a.dy) await send({ type: "move", dx: a.dx, dy: a.dy });
    if (a.sx || a.sy) await send({ type: "scroll", dx: a.sx, dy: a.sy });
    busy.current = false;
    flush();
  };

  return (
    <div className="flex h-full flex-col gap-3 px-4 py-4">
      <div
        className="relative min-h-[50vh] flex-1 touch-none select-none rounded-2xl border border-line bg-surface"
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          gesture.current ??= { t: Date.now(), moved: 0, maxPointers: 0 };
          gesture.current.maxPointers = Math.max(gesture.current.maxPointers, pointers.current.size);
        }}
        onPointerMove={(e) => {
          const p = pointers.current.get(e.pointerId);
          if (!p || !gesture.current) return;
          const dx = e.clientX - p.x;
          const dy = e.clientY - p.y;
          p.x = e.clientX;
          p.y = e.clientY;
          gesture.current.moved += Math.abs(dx) + Math.abs(dy);
          if (pointers.current.size >= 2) {
            // dois dedos: rolagem (só conta um dos dedos)
            if (e.pointerId === [...pointers.current.keys()][0]) { acc.current.sx += dx / 3; acc.current.sy += dy / 3; }
          } else {
            acc.current.dx += dx * sens;
            acc.current.dy += dy * sens;
          }
          flush();
        }}
        onPointerUp={(e) => {
          pointers.current.delete(e.pointerId);
          if (pointers.current.size > 0) return;
          const g = gesture.current;
          gesture.current = null;
          if (g && g.moved < 8 && Date.now() - g.t < 300) {
            haptic(12);
            if (g.maxPointers >= 2) button("BACK");
            else send({ type: "click" });
          }
        }}
        onPointerCancel={(e) => { pointers.current.delete(e.pointerId); gesture.current = null; }}
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-3 text-center text-[11px] leading-relaxed text-dim">
          Um dedo move · toque clica · dois dedos rolam
        </div>
      </div>
      <div className="flex items-center gap-3 text-xs text-muted">
        Velocidade
        <input type="range" min={1} max={4} step={0.5} value={sens} onChange={(e) => setSens(Number(e.target.value))} className="flex-1" />
      </div>
      <div className="grid grid-cols-3 gap-2">
        <RKey name="BACK" label="Voltar" className="h-12"><ArrowLeft className="h-5 w-5" /></RKey>
        <button onClick={() => { haptic(12); send({ type: "click" }); }} className="h-12 rounded-xl border border-accent/50 bg-accent/10 text-sm font-medium text-accent">Clicar</button>
        <RKey name="HOME" label="Início" className="h-12"><Home className="h-5 w-5" /></RKey>
      </div>
    </div>
  );
}

function KeyboardTab() {
  const { call } = useTv();
  const [text, setText] = useState("");
  const prev = useRef("");

  // tudo que é digitado vai direto para o campo de texto aberto na TV
  const onChange = async (v: string) => {
    const old = prev.current;
    prev.current = v;
    setText(v);
    let common = 0;
    while (common < old.length && common < v.length && old[common] === v[common]) common++;
    const del = old.length - common;
    if (del > 0) await call("ssap://com.webos.service.ime/deleteCharacters", { count: del });
    const add = v.slice(common);
    if (add) await call("ssap://com.webos.service.ime/insertText", { text: add, replace: 0 });
  };

  return (
    <div className="space-y-3 px-4 py-4">
      <p className="text-sm text-muted">Abra a busca de um app na TV. O que você digitar aqui aparece lá na hora.</p>
      <form onSubmit={async (e) => { e.preventDefault(); haptic(); await call("ssap://com.webos.service.ime/sendEnterKey"); setText(""); prev.current = ""; }}>
        <input
          autoFocus
          value={text}
          onChange={(e) => onChange(e.target.value)}
          enterKeyHint="search"
          autoCapitalize="none"
          autoCorrect="off"
          placeholder="Digite para a TV"
          className="h-14 w-full rounded-xl border border-line bg-surface px-4 text-lg text-fg outline-none placeholder:text-dim focus:border-accent/70"
        />
      </form>
      <div className="grid grid-cols-3 gap-2">
        <button onClick={() => { haptic(); onChange(text.slice(0, -1)); }} className="h-12 rounded-xl border border-line bg-raised text-sm">Apagar</button>
        <button onClick={() => { haptic(); call("ssap://com.webos.service.ime/deleteCharacters", { count: 200 }); setText(""); prev.current = ""; }} className="h-12 rounded-xl border border-line bg-raised text-sm">Limpar</button>
        <button onClick={() => { haptic(); call("ssap://com.webos.service.ime/sendEnterKey"); setText(""); prev.current = ""; }} className="h-12 rounded-xl border border-accent/50 bg-accent/10 text-sm font-medium text-accent">Enter</button>
      </div>
    </div>
  );
}

function ScreenTab() {
  return (
    <div className="space-y-3 px-4 py-4">
      <LiveView compact />
      <div className="grid grid-cols-5 gap-2">
        <RKey name="REWIND" label="Retroceder" className="h-12"><Rewind className="h-4 w-4" /></RKey>
        <RKey name="PLAY" label="Play" className="h-12"><Play className="h-4 w-4" /></RKey>
        <RKey name="PAUSE" label="Pausar" className="h-12"><Pause className="h-4 w-4" /></RKey>
        <RKey name="BACK" label="Voltar" className="h-12"><ArrowLeft className="h-4 w-4" /></RKey>
        <RKey name="FASTFORWARD" label="Avançar" className="h-12"><FastForward className="h-4 w-4" /></RKey>
      </div>
      <WatchingCard />
    </div>
  );
}

function AppsTab() {
  const apps = useApps();
  const { state, call } = useTv();
  const inputs = useFetch<Array<{ id: string; label: string; appId?: string; connected: boolean }>>("/api/tv/inputs");
  const current = state?.foregroundApp?.appId;
  return (
    <div className="space-y-4 px-4 py-4">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
        <button onClick={() => call("ssap://system.launcher/launch", { id: "com.webos.app.livetv" })} className={cn("shrink-0 rounded-full border px-3.5 py-2 text-sm", current === "com.webos.app.livetv" ? "border-accent/60 text-accent" : "border-line text-muted")}>TV ao vivo</button>
        {inputs.data?.filter((i) => i.connected || current === i.appId).map((i) => (
          <button key={i.id} onClick={() => { haptic(); call("ssap://tv/switchInput", { inputId: i.id }); }} className={cn("shrink-0 rounded-full border px-3.5 py-2 text-sm", current === i.appId ? "border-accent/60 text-accent" : "border-line text-muted")}>
            {i.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {(apps ?? []).filter((a) => !a.systemApp).map((a) => (
          <button
            key={a.id}
            onClick={() => { haptic(); call("ssap://system.launcher/launch", { id: a.id }, `Abrindo ${a.title}`); }}
            className={cn("overflow-hidden rounded-xl border text-left active:scale-[0.97]", current === a.id ? "border-accent/60" : "border-line")}
          >
            <span className="block aspect-[16/10] w-full" style={{ background: a.bgColor || "var(--color-raised)" }}>
              {a.icon && <img src={iconUrl(a.icon)} alt="" loading="lazy" className="h-full w-full object-contain" />}
            </span>
            <span className="block truncate bg-surface px-2 py-1.5 text-[11px] text-muted">{a.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
