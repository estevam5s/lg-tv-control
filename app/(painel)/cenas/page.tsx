"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Play, Save } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useApps } from "@/components/use-apps";
import { Button, Input, Label, PageHeader, Select } from "@/components/ui";
import { CENAS, descreve, tempoTotal, type Ajuste, type Cena } from "@/lib/cenas";
import { apiFetch, cn } from "@/lib/client";
import { duracao } from "@/lib/formato";
import { useFetch } from "@/lib/use-fetch";

type Macro = { id: string; name: string };

export default function CenasPage() {
  const salvas = useFetch<Macro[]>("/api/macros");
  return (
    <>
      <PageHeader title="Cenas" desc="Rotinas prontas. Ajuste, rode agora ou guarde para agendar." actions={<Link href="/agenda" className="text-sm text-muted hover:text-fg">Agendar uma cena</Link>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 min-[1900px]:grid-cols-4">
        {CENAS.map((c) => <Cartao key={c.id} cena={c} salva={!!salvas.data?.some((m) => m.id === `cena-${c.id}`)} aoSalvar={salvas.reload} />)}
      </div>
    </>
  );
}

function Cartao({ cena: c, salva, aoSalvar }: { cena: Cena; salva: boolean; aoSalvar: () => Promise<void> }) {
  const { notify, casa } = useTv();
  const apps = useApps();
  const [a, setA] = useState<Ajuste>({ volume: 15, app: "", entrada: "HDMI_1", ...c.padrao });
  const [todos, setTodos] = useState(false);
  const passos = c.passos(a);
  const total = tempoTotal(passos);
  const vistos = todos ? passos : passos.slice(0, 4);

  const guardar = () => apiFetch<Macro>("/api/macros", { json: { id: `cena-${c.id}`, name: c.nome, steps: passos } });
  const falhou = (e: unknown) => notify((e as Error).message, "error");

  return (
    <article className="flex flex-col rounded-lg border border-line bg-surface p-5 transition-colors hover:border-dim">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{c.nome}</h2>
        {salva && <span className="flex items-center gap-1 text-xs text-ok"><Check className="h-3.5 w-3.5" /> guardada</span>}
      </div>
      <p className="mt-1 text-sm text-muted">{c.texto}</p>

      <ol className="my-4 space-y-1.5 border-l border-line pl-4 text-sm">
        {vistos.map((s, i) => (
          <li key={i} className={cn("relative", s.kind === "wait" ? "text-dim" : "text-fg")}>
            <span className={cn("absolute -left-[19.5px] top-[7px] h-1.5 w-1.5 rounded-full", s.kind === "wait" ? "bg-line" : "bg-accent")} />
            {descreve(s)}
          </li>
        ))}
        {passos.length > 4 && (
          <li><button onClick={() => setTodos(!todos)} className="text-xs text-muted underline underline-offset-4 hover:text-fg">{todos ? "Mostrar menos" : `Mais ${passos.length - 4} passos`}</button></li>
        )}
      </ol>

      <div className="mt-auto grid grid-cols-2 gap-3">
        {c.pede.includes("app") && (
          <label className="min-w-0"><Label>App</Label>
            <Select value={a.app} onChange={(e) => setA({ ...a, app: e.target.value })}>
              {!apps?.some((x) => x.id === a.app) && <option value={a.app}>{a.app === "netflix" ? "Netflix" : "YouTube"}</option>}
              {apps?.filter((x) => !x.systemApp).map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}
            </Select>
          </label>
        )}
        {c.pede.includes("entrada") && (
          <label className="min-w-0"><Label>Entrada</Label>
            <Select value={a.entrada} onChange={(e) => setA({ ...a, entrada: e.target.value })}>
              {[1, 2, 3].map((n) => <option key={n} value={`HDMI_${n}`}>HDMI {n}</option>)}
            </Select>
          </label>
        )}
        {c.pede.includes("volume") && (
          <label className="min-w-0"><Label>Volume</Label>
            <Input type="number" min={0} max={100} value={a.volume} onChange={(e) => setA({ ...a, volume: Math.max(0, Math.min(100, Number(e.target.value) || 0)) })} />
          </label>
        )}
      </div>
      <div className="mt-4 flex items-center gap-2">
        <Button variant="primary" disabled={casa === "fora"} action={async () => {
          try {
            await guardar();
            // cena longa continua no servidor de casa; a tela não espera ela acabar
            const corrida = apiFetch("/api/macros/run", { json: { id: `cena-${c.id}` } });
            if (total > 20000) { corrida.catch(() => {}); notify(`${c.nome} começou. Segue por ${duracao(total)}, mesmo com esta página fechada.`); }
            else { await corrida; notify(`${c.nome}: pronto`); }
            await aoSalvar();
          } catch (e) { falhou(e); }
        }}><Play className="h-4 w-4" /> Rodar</Button>
        <Button disabled={casa === "fora"} action={async () => { try { await guardar(); await aoSalvar(); notify(`${c.nome} está em Automações`); } catch (e) { falhou(e); } }}>
          <Save className="h-4 w-4" /> {salva ? "Atualizar" : "Guardar"}
        </Button>
        {total > 0 && <span className="ml-auto font-mono text-xs text-dim">{total < 60000 ? `${Math.round(total / 1000)} s` : duracao(total)}</span>}
      </div>
    </article>
  );
}
