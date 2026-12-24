"use client";

import { useMemo, useState } from "react";
import { RefreshCw, Search, X } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { loadApps, useApps } from "@/components/use-apps";
import { Button, Empty, Input, PageHeader, Spinner } from "@/components/ui";
import { cn, iconUrl } from "@/lib/client";

export default function AppsPage() {
  const apps = useApps();
  const { state, call } = useTv();
  const [q, setQ] = useState("");
  const [showSystem, setShowSystem] = useState(false);
  const current = state?.foregroundApp?.appId;

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (apps ?? [])
      .filter((a) => showSystem || !a.systemApp)
      .filter((a) => !term || a.title.toLowerCase().includes(term) || a.id.toLowerCase().includes(term));
  }, [apps, q, showSystem]);

  return (
    <>
      <PageHeader
        title="Apps"
        desc={apps ? `${apps.length} apps instalados na TV` : "Carregando a lista da TV"}
        actions={<Button size="sm" action={() => loadApps(true).catch(() => {})}><RefreshCw className="h-4 w-4" /> Atualizar</Button>}
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-60 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-dim" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar app" className="pl-9" />
        </div>
        <label className="flex items-center gap-2 text-sm text-muted">
          <input type="checkbox" checked={showSystem} onChange={(e) => setShowSystem(e.target.checked)} />
          Mostrar apps do sistema
        </label>
      </div>

      {!apps ? (
        state?.status === "connected" ? <Spinner /> : <Empty>Ligue a TV para ver os apps.</Empty>
      ) : list.length === 0 ? (
        <Empty>Nenhum app com esse nome.</Empty>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {list.map((a) => {
            const running = current === a.id;
            return (
              <div key={a.id} className={cn("group overflow-hidden rounded-lg border bg-surface", running ? "border-accent/60" : "border-line")}>
                <button onClick={() => call("ssap://system.launcher/launch", { id: a.id }, `Abrindo ${a.title}`)} className="block w-full">
                  <span className="block aspect-[16/9] w-full" style={{ background: a.bgColor || "var(--color-raised)" }}>
                    {a.icon && <img src={iconUrl(a.icon)} alt="" loading="lazy" className="h-full w-full object-contain transition group-hover:scale-[1.03]" />}
                  </span>
                </button>
                <div className="flex items-center gap-2 px-3 py-2">
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm">{a.title}</div>
                    <div className="truncate font-mono text-[10px] text-dim">{a.id}</div>
                  </div>
                  {running && (
                    <button onClick={() => call("ssap://system.launcher/close", { id: a.id }, `${a.title} fechado`)} title="Fechar app" className="rounded p-1 text-muted hover:bg-raised hover:text-fg">
                      <X className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
