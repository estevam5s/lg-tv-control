"use client";

import { Clapperboard, Sparkles } from "lucide-react";
import { useTv } from "./tv-provider";
import { useAppNames } from "./use-apps";
import { Button, Spinner } from "./ui";
import { apiFetch, cn } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";
import { useState } from "react";

type Watching = {
  identified: boolean;
  title: string | null;
  original_title: string | null;
  kind: string;
  year: number | null;
  season_episode: string | null;
  confidence: "alta" | "media" | "baixa";
  scene: string;
  synopsis: string | null;
  appId?: string;
  at: number;
};

const KIND: Record<string, string> = {
  filme: "Filme", serie: "Série", anime: "Anime", desenho: "Desenho", documentario: "Documentário",
  tv_aberta: "TV aberta", esporte: "Esporte", noticias: "Notícias", video_internet: "Vídeo", jogo: "Jogo", menu: "Menu do app", outro: "Outro",
};

/** "O que está passando": app aberto + identificação da obra pela imagem. */
export function WatchingCard({ className }: { className?: string }) {
  const { state, notify } = useTv();
  const names = useAppNames();
  const cfg = useFetch<{ enabled: boolean }>("/api/tv/identify");
  const [busy, setBusy] = useState(false);
  const w = state?.watching as unknown as Watching | undefined;
  const appId = state?.foregroundApp?.appId;
  const live = appId === "com.webos.app.livetv";

  const identify = async () => {
    setBusy(true);
    try {
      await apiFetch("/api/tv/identify", { method: "POST" });
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className={cn("rounded-lg border border-line bg-surface p-4", className)}>
      <div className="flex items-start gap-3">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-md bg-raised"><Clapperboard className="h-5 w-5 text-accent" /></div>
        <div className="min-w-0 flex-1">
          <div className="text-xs text-muted">Assistindo em {appId ? names[appId] ?? appId : "..."}</div>
          {live && state?.channel ? (
            <div className="truncate text-base font-semibold">Canal {state.channel.channelNumber} · {state.channel.channelName}</div>
          ) : w?.identified && w.title ? (
            <div className="text-base font-semibold leading-snug">
              {w.title}
              {w.year && <span className="ml-1.5 font-normal text-muted">({w.year})</span>}
            </div>
          ) : (
            <div className="text-base font-semibold">{w ? "Não reconhecido" : "Título ainda não identificado"}</div>
          )}
        </div>
      </div>

      {w && (
        <div className="mt-3 space-y-2 text-sm">
          <div className="flex flex-wrap gap-1.5 text-[11px]">
            <span className="rounded border border-line px-1.5 py-0.5 text-muted">{KIND[w.kind] ?? w.kind}</span>
            {w.season_episode && <span className="rounded border border-line px-1.5 py-0.5 text-muted">{w.season_episode}</span>}
            <span className={cn("rounded border px-1.5 py-0.5", w.confidence === "alta" ? "border-ok/40 text-ok" : w.confidence === "media" ? "border-warn/40 text-warn" : "border-line text-dim")}>
              confiança {w.confidence}
            </span>
            {w.original_title && w.original_title !== w.title && <span className="rounded border border-line px-1.5 py-0.5 text-dim">{w.original_title}</span>}
          </div>
          <p className="text-muted"><span className="text-fg">Na cena:</span> {w.scene}</p>
          {w.synopsis && <p className="text-muted">{w.synopsis}</p>}
          <p className="text-[11px] text-dim">Identificado às {new Date(w.at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} pela imagem da tela.</p>
        </div>
      )}

      <div className="mt-3">
        {cfg.data && !cfg.data.enabled ? (
          <p className="text-xs text-dim">A TV não informa o título do que está passando. Para identificar pela imagem, coloque ANTHROPIC_API_KEY no arquivo .env.local e reinicie o servidor.</p>
        ) : (
          <Button size="sm" onClick={identify} disabled={busy || state?.status !== "connected"}>
            {busy ? <Spinner /> : <Sparkles className="h-4 w-4" />} {busy ? "Analisando a tela..." : w ? "Identificar de novo" : "O que está passando?"}
          </Button>
        )}
      </div>
    </section>
  );
}
