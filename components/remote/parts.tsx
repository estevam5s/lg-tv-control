"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, CornerDownLeft, Delete, FastForward, Home, Info, List,
  Menu, MousePointer2, Pause, Play, Rewind, Settings, Square, Volume1, Volume2, VolumeX,
} from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { Button, Input, PageHeader, Section } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";

export const KEYMAP: Record<string, string> = {
  ArrowUp: "UP", ArrowDown: "DOWN", ArrowLeft: "LEFT", ArrowRight: "RIGHT", Enter: "ENTER",
  Escape: "BACK", Backspace: "BACK", h: "HOME", "+": "VOLUMEUP", "=": "VOLUMEUP", "-": "VOLUMEDOWN",
  m: "MUTE", " ": "PLAY", PageUp: "CHANNELUP", PageDown: "CHANNELDOWN", i: "INFO", s: "MENU",
};

/** Atalhos do teclado físico (computador) para os botões da TV. */
export function useKeyboardShortcuts() {
  const { button } = useTv();
  const [pressed, setPressed] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || e.metaKey || e.ctrlKey || e.altKey) return;
      const key = /^[0-9]$/.test(e.key) ? e.key : KEYMAP[e.key];
      if (!key) return;
      e.preventDefault();
      setPressed(key);
      setTimeout(() => setPressed(null), 140);
      button(key);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [button]);
  return pressed;
}

export function DesktopRemote() {
  const pressed = useKeyboardShortcuts();
  return (
    <>
      <PageHeader title="Controle remoto" desc="Funciona com o teclado: setas, Enter, Esc, H, +/-, M, espaço e números." />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr]">
        <Remote pressed={pressed} />
        <div className="space-y-4">
          <Touchpad />
          <Keyboard />
          <NumberPad />
        </div>
      </div>
    </>
  );
}

export function Key({ name, children, className, pressed, label }: { name: string; children: React.ReactNode; className?: string; pressed?: string | null; label?: string }) {
  const { button } = useTv();
  return (
    <button
      aria-label={label ?? name}
      title={label}
      onClick={() => button(name)}
      className={cn(
        "grid select-none place-items-center rounded-md border border-line bg-raised text-fg transition active:scale-95 active:bg-hover",
        pressed === name && "scale-95 border-accent/70 bg-hover",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Remote({ pressed }: { pressed: string | null }) {
  const { state, call } = useTv();
  const p = pressed;
  return (
    <Section id="botoes" className="lg:sticky lg:top-20 lg:self-start">
      <div className="mx-auto max-w-[340px] space-y-5">
        <div className="grid grid-cols-4 gap-2">
          <Key name="HOME" pressed={p} label="Início" className="h-11"><Home className="h-4 w-4" /></Key>
          <Key name="MENU" pressed={p} label="Configurações" className="h-11"><Settings className="h-4 w-4" /></Key>
          <Key name="QMENU" pressed={p} label="Menu rápido" className="h-11"><Menu className="h-4 w-4" /></Key>
          <Key name="INFO" pressed={p} label="Informações" className="h-11"><Info className="h-4 w-4" /></Key>
        </div>

        {/* direcional */}
        <div className="relative mx-auto aspect-square w-60 rounded-full border border-line bg-surface p-2">
          <Key name="UP" pressed={p} label="Cima" className="absolute left-1/2 top-2 h-16 w-20 -translate-x-1/2 rounded-b-md rounded-t-[40px]"><ChevronUp className="h-6 w-6" /></Key>
          <Key name="DOWN" pressed={p} label="Baixo" className="absolute bottom-2 left-1/2 h-16 w-20 -translate-x-1/2 rounded-b-[40px] rounded-t-md"><ChevronDown className="h-6 w-6" /></Key>
          <Key name="LEFT" pressed={p} label="Esquerda" className="absolute left-2 top-1/2 h-20 w-16 -translate-y-1/2 rounded-l-[40px] rounded-r-md"><ChevronLeft className="h-6 w-6" /></Key>
          <Key name="RIGHT" pressed={p} label="Direita" className="absolute right-2 top-1/2 h-20 w-16 -translate-y-1/2 rounded-l-md rounded-r-[40px]"><ChevronRight className="h-6 w-6" /></Key>
          <Key name="ENTER" pressed={p} label="OK" className="absolute left-1/2 top-1/2 h-20 w-20 -translate-x-1/2 -translate-y-1/2 rounded-full border-accent/40 text-sm font-semibold">OK</Key>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <Key name="BACK" pressed={p} label="Voltar" className="h-11"><ArrowLeft className="h-4 w-4" /></Key>
          <Key name="LIST" pressed={p} label="Lista de canais" className="h-11"><List className="h-4 w-4" /></Key>
          <Key name="EXIT" pressed={p} label="Sair" className="h-11 text-xs font-medium">SAIR</Key>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-3">
          <div className="flex flex-col overflow-hidden rounded-md border border-line">
            <Key name="VOLUMEUP" pressed={p} label="Volume +" className="h-12 rounded-none border-0"><Volume2 className="h-4 w-4" /></Key>
            <div className="border-y border-line bg-surface py-1 text-center font-mono text-xs text-muted">VOL {state?.volume ?? "-"}</div>
            <Key name="VOLUMEDOWN" pressed={p} label="Volume -" className="h-12 rounded-none border-0"><Volume1 className="h-4 w-4" /></Key>
          </div>
          <button
            onClick={() => call("ssap://audio/setMute", { mute: !state?.muted })}
            aria-label="Mudo"
            className={cn("w-14 rounded-md border", state?.muted ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-raised")}
          >
            <VolumeX className="mx-auto h-4 w-4" />
          </button>
          <div className="flex flex-col overflow-hidden rounded-md border border-line">
            <Key name="CHANNELUP" pressed={p} label="Canal +" className="h-12 rounded-none border-0"><ChevronUp className="h-4 w-4" /></Key>
            <div className="border-y border-line bg-surface py-1 text-center font-mono text-xs text-muted">CH {state?.channel?.channelNumber ?? "-"}</div>
            <Key name="CHANNELDOWN" pressed={p} label="Canal -" className="h-12 rounded-none border-0"><ChevronDown className="h-4 w-4" /></Key>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-2">
          <Key name="REWIND" pressed={p} label="Retroceder" className="h-11"><Rewind className="h-4 w-4" /></Key>
          <Key name="PLAY" pressed={p} label="Play" className="h-11"><Play className="h-4 w-4" /></Key>
          <Key name="PAUSE" pressed={p} label="Pausar" className="h-11"><Pause className="h-4 w-4" /></Key>
          <Key name="STOP" pressed={p} label="Parar" className="h-11"><Square className="h-3.5 w-3.5" /></Key>
          <Key name="FASTFORWARD" pressed={p} label="Avançar" className="h-11"><FastForward className="h-4 w-4" /></Key>
        </div>

        <div className="grid grid-cols-4 gap-2">
          {[["RED", "bg-red-500"], ["GREEN", "bg-green-500"], ["YELLOW", "bg-yellow-400"], ["BLUE", "bg-blue-500"]].map(([n, c]) => (
            <Key key={n} name={n} pressed={p} className="h-8"><span className={cn("h-1.5 w-8 rounded-full", c)} /></Key>
          ))}
        </div>
      </div>
    </Section>
  );
}

export function Touchpad() {
  const { notify } = useTv();
  const acc = useRef({ dx: 0, dy: 0, sx: 0, sy: 0 });
  const busy = useRef(false);
  const last = useRef<{ x: number; y: number; t: number; moved: number } | null>(null);
  const [active, setActive] = useState(false);

  const send = (json: unknown) => apiFetch("/api/tv/pointer", { json }).catch((e) => notify((e as Error).message, "error"));

  // envia o movimento acumulado sem empilhar requisições
  const flush = async () => {
    if (busy.current) return;
    const a = acc.current;
    if (!a.dx && !a.dy && !a.sx && !a.sy) return;
    busy.current = true;
    const move = { dx: a.dx, dy: a.dy };
    const scroll = { dx: a.sx, dy: a.sy };
    acc.current = { dx: 0, dy: 0, sx: 0, sy: 0 };
    if (move.dx || move.dy) await send({ type: "move", ...move });
    if (scroll.dx || scroll.dy) await send({ type: "scroll", ...scroll });
    busy.current = false;
    flush();
  };

  return (
    <Section id="touchpad" title="Touchpad" desc="Arraste para mover o cursor, toque para clicar, role com a roda do mouse ou dois dedos no trackpad.">
      <div
        className={cn("relative grid h-56 touch-none select-none place-items-center rounded-md border bg-bg", active ? "border-accent/60" : "border-line")}
        onPointerDown={(e) => {
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          last.current = { x: e.clientX, y: e.clientY, t: Date.now(), moved: 0 };
          setActive(true);
        }}
        onPointerMove={(e) => {
          const l = last.current;
          if (!l) return;
          const dx = e.clientX - l.x;
          const dy = e.clientY - l.y;
          l.x = e.clientX;
          l.y = e.clientY;
          l.moved += Math.abs(dx) + Math.abs(dy);
          acc.current.dx += dx * 1.6;
          acc.current.dy += dy * 1.6;
          flush();
        }}
        onPointerUp={() => {
          const l = last.current;
          last.current = null;
          setActive(false);
          if (l && l.moved < 6 && Date.now() - l.t < 300) send({ type: "click" });
        }}
        onWheel={(e) => {
          acc.current.sx += (Math.sign(e.deltaX) * Math.min(Math.abs(e.deltaX), 40)) / 4;
          acc.current.sy += (Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 40)) / 4;
          flush();
        }}
      >
        <div className="pointer-events-none flex flex-col items-center gap-2 text-dim">
          <MousePointer2 className="h-5 w-5" />
          <span className="text-xs">Área do cursor</span>
        </div>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button onClick={() => send({ type: "click" })}>Clicar</Button>
        <Button onClick={() => send({ type: "move", dx: 1, dy: 0 })}>Mostrar cursor</Button>
      </div>
    </Section>
  );
}

export function Keyboard() {
  const { call } = useTv();
  const [text, setText] = useState("");
  const [live, setLive] = useState(false);
  const prev = useRef("");

  // modo "ao vivo": cada letra digitada vai direto para o campo de texto aberto na TV
  const onLiveChange = async (v: string) => {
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
    <Section
      id="teclado"
      title="Teclado"
      desc="Abra um campo de busca na TV e digite aqui."
      actions={
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={live} onChange={(e) => { setLive(e.target.checked); setText(""); prev.current = ""; }} />
          Ao vivo
        </label>
      }
    >
      <form
        className="flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (live) {
            await call("ssap://com.webos.service.ime/sendEnterKey");
            setText("");
            prev.current = "";
            return;
          }
          if (!text) return;
          await call("ssap://com.webos.service.ime/insertText", { text, replace: 0 }, "Texto enviado");
          setText("");
        }}
      >
        <Input value={text} onChange={(e) => (live ? onLiveChange(e.target.value) : setText(e.target.value))} placeholder={live ? "Digitando direto na TV" : "Texto para enviar"} />
        <Button type="submit" variant="primary">{live ? <CornerDownLeft className="h-4 w-4" /> : "Enviar"}</Button>
      </form>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Button size="sm" onClick={() => call("ssap://com.webos.service.ime/deleteCharacters", { count: 1 })}><Delete className="h-4 w-4" /> Apagar</Button>
        <Button size="sm" onClick={() => call("ssap://com.webos.service.ime/deleteCharacters", { count: 200 })}>Limpar campo</Button>
        <Button size="sm" onClick={() => call("ssap://com.webos.service.ime/sendEnterKey")}><CornerDownLeft className="h-4 w-4" /> Enter</Button>
      </div>
    </Section>
  );
}

export function NumberPad() {
  return (
    <Section id="numeros" title="Números">
      <div className="grid grid-cols-6 gap-2 sm:grid-cols-12">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"].map((n) => <Key key={n} name={n} className="h-11 font-mono">{n}</Key>)}
        <Key name="DASH" label="Traço" className="h-11 font-mono">-</Key>
        <Key name="ENTER" label="Confirmar" className="h-11"><CornerDownLeft className="h-4 w-4" /></Key>
      </div>
    </Section>
  );
}
