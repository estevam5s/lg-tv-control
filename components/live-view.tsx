"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Maximize2, Pause, Play } from "lucide-react";
import { useTv } from "./tv-provider";
import { cn } from "@/lib/client";

type Stats = { fps: number; age: number; capture: number };

/** Espelho da tela da TV por long-poll de quadros JPEG (~1 quadro por segundo). */
export function LiveView({ className, compact = false }: { className?: string; compact?: boolean }) {
  const { state } = useTv();
  const [src, setSrc] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const [stats, setStats] = useState<Stats | null>(null);
  const [error, setError] = useState<string | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const connected = state?.status === "connected";

  useEffect(() => {
    if (!running || !connected) return;
    let alive = true;
    let seq = 0;
    let current: string | null = null;
    const ctrl = new AbortController();
    (async () => {
      while (alive) {
        try {
          const r = await fetch(`/api/tv/live?after=${seq}`, { cache: "no-store", signal: ctrl.signal });
          if (!r.ok) {
            const msg = ((await r.json().catch(() => ({}))) as { error?: string }).error ?? `Erro ${r.status}`;
            if (alive) setError(msg);
            await new Promise((res) => setTimeout(res, 2000));
            continue;
          }
          const next = Number(r.headers.get("X-Frame-Seq") ?? 0);
          const blob = await r.blob();
          if (!alive) break;
          if (next !== seq) {
            seq = next;
            const url = URL.createObjectURL(blob);
            // pré-carrega antes de trocar para não piscar
            await new Promise<void>((res) => { const img = new Image(); img.onload = img.onerror = () => res(); img.src = url; });
            if (!alive) { URL.revokeObjectURL(url); break; }
            setSrc(url);
            if (current) URL.revokeObjectURL(current);
            current = url;
            setStats({
              fps: Number(r.headers.get("X-Fps") ?? 0),
              age: Number(r.headers.get("X-Frame-Age") ?? 0),
              capture: Number(r.headers.get("X-Frame-Ms") ?? 0),
            });
            setError(null);
          }
        } catch (e) {
          if ((e as Error).name === "AbortError") break;
          await new Promise((res) => setTimeout(res, 1500));
        }
      }
    })();
    return () => {
      alive = false;
      ctrl.abort();
      if (current) setTimeout(() => URL.revokeObjectURL(current!), 2000);
    };
  }, [running, connected]);

  return (
    <div ref={box} className={cn("group relative overflow-hidden rounded-lg border border-line bg-black", className)}>
      <div className="relative aspect-video w-full">
        {src ? (
          <img src={src} alt="Tela da TV ao vivo" className="absolute inset-0 h-full w-full object-contain" />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-sm text-muted">
            {!connected ? "TV desconectada" : error ?? "Conectando à tela da TV..."}
          </div>
        )}
        {!running && src && <div className="absolute inset-0 grid place-items-center bg-black/50 text-sm">Pausado</div>}
      </div>

      <div className={cn("flex items-center gap-2 border-t border-line bg-surface px-3 py-2 text-xs", compact && "px-2 py-1.5")}>
        <span className={cn("flex items-center gap-1.5", running && src ? "text-bad" : "text-dim")}>
          <span className={cn("h-1.5 w-1.5 rounded-full", running && src ? "animate-pulse bg-bad" : "bg-dim")} />
          {running ? "AO VIVO" : "PAUSADO"}
        </span>
        {stats && (
          <span className="truncate font-mono text-dim">
            {stats.fps.toFixed(1)} qps · atraso {((stats.age + stats.capture) / 1000).toFixed(1)}s
          </span>
        )}
        {error && src && <span className="truncate text-warn">{error}</span>}
        <div className="ml-auto flex items-center gap-1">
          <IconBtn label={running ? "Pausar espelho" : "Retomar espelho"} onClick={() => setRunning((r) => !r)}>
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
          </IconBtn>
          {src && (
            <a href={src} download={`tv-${new Date().toISOString().slice(0, 19).replace(/:/g, "-")}.jpg`} aria-label="Salvar quadro" title="Salvar quadro" className="rounded p-1.5 text-muted hover:bg-raised hover:text-fg">
              <Download className="h-3.5 w-3.5" />
            </a>
          )}
          <IconBtn label="Tela cheia" onClick={() => box.current?.requestFullscreen?.()}>
            <Maximize2 className="h-3.5 w-3.5" />
          </IconBtn>
        </div>
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="rounded p-1.5 text-muted hover:bg-raised hover:text-fg">
      {children}
    </button>
  );
}
