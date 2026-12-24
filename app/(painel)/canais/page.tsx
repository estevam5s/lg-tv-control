"use client";

import { useMemo, useState } from "react";
import { ChevronDown, ChevronUp, RefreshCw, Search, Star } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { Button, Empty, Input, PageHeader, Section, Spinner } from "@/components/ui";
import { cn } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type InputDev = { id: string; label: string; connected: boolean; appId?: string };
type Channel = { channelId: string; channelNumber: string; channelName: string; hd: boolean; radio: boolean; favorite: boolean };

export default function ChannelsPage() {
  const { state, call } = useTv();
  const inputs = useFetch<InputDev[]>("/api/tv/inputs");
  const [loadCh, setLoadCh] = useState(false);
  const channels = useFetch<Channel[]>(loadCh ? "/api/tv/channels" : null);
  const [q, setQ] = useState("");
  const [onlyFav, setOnlyFav] = useState(false);
  const app = state?.foregroundApp?.appId;

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (channels.data ?? []).filter((c) => (!onlyFav || c.favorite) && (!t || c.channelName.toLowerCase().includes(t) || c.channelNumber.startsWith(t)));
  }, [channels.data, q, onlyFav]);

  return (
    <>
      <PageHeader title="Entradas e canais" desc="Troque a fonte de vídeo ou sintonize um canal da TV aberta." />
      <div className="grid gap-4 lg:grid-cols-[360px_1fr]">
        <Section id="entradas" title="Entradas" actions={<Button size="sm" variant="ghost" action={inputs.reload}><RefreshCw className="h-4 w-4" /></Button>}>
          {inputs.loading && !inputs.data ? <Spinner /> : inputs.error ? <Empty>{inputs.error}</Empty> : (
            <div className="space-y-2">
              <button
                onClick={() => call("ssap://system.launcher/launch", { id: "com.webos.app.livetv" }, "TV ao vivo")}
                className={cn("flex w-full items-center justify-between rounded-md border px-3 py-3 text-left hover:bg-raised", app === "com.webos.app.livetv" ? "border-accent/60 bg-accent/5" : "border-line")}
              >
                <span className="text-sm font-medium">TV ao vivo</span>
                <span className="text-xs text-dim">antena</span>
              </button>
              {inputs.data?.map((i) => {
                const active = app === i.appId;
                return (
                  <button
                    key={i.id}
                    onClick={() => call("ssap://tv/switchInput", { inputId: i.id }, `Mudando para ${i.label}`)}
                    className={cn("flex w-full items-center justify-between rounded-md border px-3 py-3 text-left hover:bg-raised", active ? "border-accent/60 bg-accent/5" : "border-line")}
                  >
                    <div>
                      <div className="text-sm font-medium">{i.label}</div>
                      <div className="font-mono text-[11px] text-dim">{i.id}</div>
                    </div>
                    <span className={cn("flex items-center gap-1.5 text-xs", active ? "text-accent" : i.connected ? "text-ok" : "text-dim")}>
                      <span className={cn("h-1.5 w-1.5 rounded-full", active ? "bg-accent" : i.connected ? "bg-ok" : "bg-dim")} />
                      {active ? "em uso" : i.connected ? "com sinal" : "sem sinal"}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </Section>

        <Section
          id="canais"
          title="Canais"
          desc={state?.channel ? `Sintonizado: ${state.channel.channelNumber} ${state.channel.channelName}` : undefined}
          actions={
            <>
              <Button size="sm" onClick={() => call("ssap://tv/channelDown")}><ChevronDown className="h-4 w-4" /></Button>
              <Button size="sm" onClick={() => call("ssap://tv/channelUp")}><ChevronUp className="h-4 w-4" /></Button>
            </>
          }
        >
          {!loadCh ? (
            <div className="flex flex-col items-start gap-3">
              <p className="text-sm text-muted">A lista vem da busca de canais feita na TV. Pode demorar alguns segundos.</p>
              <Button onClick={() => setLoadCh(true)}>Carregar canais</Button>
            </div>
          ) : channels.loading && !channels.data ? <Spinner /> : channels.error ? <Empty>{channels.error}</Empty> : (
            <>
              <div className="mb-3 flex flex-wrap items-center gap-3">
                <div className="relative min-w-48 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
                  <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nome ou número" className="pl-9" />
                </div>
                <label className="flex items-center gap-2 text-sm text-muted">
                  <input type="checkbox" checked={onlyFav} onChange={(e) => setOnlyFav(e.target.checked)} /> Favoritos
                </label>
              </div>
              {list.length === 0 ? (
                <Empty>{channels.data?.length ? "Nenhum canal encontrado." : "A TV não tem canais sintonizados. Faça a busca automática na TV."}</Empty>
              ) : (
                <div className="max-h-[60vh] divide-y divide-line overflow-y-auto rounded-md border border-line">
                  {list.map((c) => {
                    const active = state?.channel?.channelId === c.channelId;
                    return (
                      <button
                        key={c.channelId}
                        onClick={() => call("ssap://tv/openChannel", { channelId: c.channelId }, `Canal ${c.channelNumber}`)}
                        className={cn("flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-raised", active && "bg-accent/5")}
                      >
                        <span className={cn("w-14 font-mono text-sm tabular-nums", active ? "text-accent" : "text-muted")}>{c.channelNumber}</span>
                        <span className="flex-1 truncate text-sm">{c.channelName || "Sem nome"}</span>
                        {c.favorite && <Star className="h-3.5 w-3.5 fill-accent text-accent" />}
                        {c.hd && <span className="rounded border border-line px-1 text-[10px] text-dim">HD</span>}
                        {c.radio && <span className="rounded border border-line px-1 text-[10px] text-dim">Rádio</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </Section>
      </div>
    </>
  );
}
