"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "@/lib/client";

export type TvState = {
  status: "disconnected" | "connecting" | "pairing" | "connected";
  ip: string;
  name: string;
  model?: string;
  error?: string;
  volume?: number;
  muted?: boolean;
  soundOutput?: string;
  foregroundApp?: { appId: string };
  channel?: { channelId: string; channelNumber: string; channelName: string };
  power?: string;
  sleepTimerEndsAt?: number;
  watching?: Record<string, unknown> & { at: number };
};

export type LogEntry = { t: number; level: "info" | "warn" | "error"; msg: string };
type Toast = { id: number; msg: string; kind: "ok" | "error" };

type Ctx = {
  state: TvState | null;
  live: boolean;
  logs: LogEntry[];
  call: <T = Record<string, unknown>>(uri: string, payload?: unknown, okMsg?: string) => Promise<T | undefined>;
  button: (name: string) => Promise<void>;
  power: (action: "on" | "off" | "screenOff" | "screenOn") => Promise<void>;
  notify: (msg: string, kind?: Toast["kind"]) => void;
};

const TvCtx = createContext<Ctx | null>(null);

export function useTv() {
  const c = useContext(TvCtx);
  if (!c) throw new Error("useTv fora do TvProvider");
  return c;
}

export function TvProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<TvState | null>(null);
  const [live, setLive] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastId = useRef(0);

  const notify = useCallback((msg: string, kind: Toast["kind"] = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 5000 : 2500);
  }, []);

  useEffect(() => {
    if (location.pathname.startsWith("/login")) return;
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout>;
    let watchdog: ReturnType<typeof setTimeout>;
    let poll: ReturnType<typeof setInterval> | null = null;
    let alive = true;
    apiFetch<LogEntry[]>("/api/tv/log").then(setLogs).catch(() => {});

    // Pela internet (Vercel + túnel) o SSE chega em buffer e nunca entrega nada:
    // se nenhum estado vier em 5 s, passamos a consultar a cada 2 s.
    const startPolling = () => {
      if (poll) return;
      es?.close();
      let tick = 0;
      const once = async () => {
        try {
          const s = await apiFetch<TvState>("/api/tv/status");
          if (!alive) return;
          setState(s);
          setLive(true);
          if (tick++ % 5 === 0) apiFetch<LogEntry[]>("/api/tv/log").then((l) => alive && setLogs(l)).catch(() => {});
        } catch {
          if (alive) setLive(false);
        }
      };
      once();
      poll = setInterval(once, 2000);
    };

    const open = () => {
      es = new EventSource("/api/tv/events");
      watchdog = setTimeout(startPolling, 5000);
      es.addEventListener("state", (e) => {
        clearTimeout(watchdog);
        setLive(true);
        setState(JSON.parse((e as MessageEvent).data));
      });
      es.addEventListener("log", (e) => setLogs((l) => [...l.slice(-199), JSON.parse((e as MessageEvent).data)]));
      es.addEventListener("error", () => {
        if (poll) return;
        clearTimeout(watchdog);
        setLive(false);
        es?.close();
        apiFetch("/api/auth").catch(() => {});
        retry = setTimeout(open, 3000);
      });
    };
    open();
    return () => {
      alive = false;
      clearTimeout(retry);
      clearTimeout(watchdog);
      if (poll) clearInterval(poll);
      es?.close();
    };
  }, []);

  const call = useCallback<Ctx["call"]>(
    async (uri, payload, okMsg) => {
      try {
        const r = await apiFetch<{ result: unknown }>("/api/tv/request", { json: { uri, payload } });
        if (okMsg) notify(okMsg);
        return r.result as never;
      } catch (e) {
        notify((e as Error).message, "error");
        return undefined;
      }
    },
    [notify],
  );

  const button = useCallback(
    async (name: string) => {
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(8);
      try {
        await apiFetch("/api/tv/button", { json: { name } });
      } catch (e) {
        notify((e as Error).message, "error");
      }
    },
    [notify],
  );

  const power = useCallback<Ctx["power"]>(
    async (action) => {
      const labels = { on: "Sinal para ligar enviado", off: "Desligando a TV", screenOff: "Tela apagada", screenOn: "Tela acesa" };
      try {
        await apiFetch("/api/tv/power", { json: { action } });
        notify(labels[action]);
      } catch (e) {
        notify((e as Error).message, "error");
      }
    },
    [notify],
  );

  const value = useMemo(() => ({ state, live, logs, call, button, power, notify }), [state, live, logs, call, button, power, notify]);

  return (
    <TvCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4 md:bottom-6 md:items-end md:px-6">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto max-w-sm rounded-md border px-3.5 py-2.5 text-sm shadow-lg ${
              t.kind === "error" ? "border-red-900/60 bg-red-950 text-red-100" : "border-line bg-raised text-fg"
            }`}
          >
            {t.msg}
          </div>
        ))}
      </div>
    </TvCtx.Provider>
  );
}
