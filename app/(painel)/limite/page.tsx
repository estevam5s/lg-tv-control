"use client";

import { useState } from "react";
import { BellRing, Power } from "lucide-react";
import { Anel } from "@/components/anel";
import { useTv } from "@/components/tv-provider";
import { Button, Empty, Input, Label, PageHeader, Section, Spinner } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";
import { daqui, duracao, type Uso } from "@/lib/formato";
import { usePref } from "@/lib/pref";
import { useFetch } from "@/lib/use-fetch";

export default function LimitePage() {
  const { notify, casa } = useTv();
  const [meta, setMeta] = usePref("lgtv:meta-min", 180);
  const { data: u, error } = useFetch<Uso>("/api/stats?dias=28");
  const [hora, setHora] = useState("21:30");
  const [recado, setRecado] = useState("Está na hora de desligar a TV");
  const limite = meta * 60000;
  const resta = u ? limite - u.todayMs : 0;
  const passou = resta < 0;
  const contaveis = u?.perDay.filter((d) => +new Date(`${d.day}T23:59:59`) >= u.trackingSince) ?? [];
  const dentro = contaveis.filter((d) => d.ms <= limite).length;
  const fora = casa === "fora";

  return (
    <>
      <PageHeader title="Limite de uso" desc="Combine um tempo por dia e veja se ele está sendo cumprido." />
      <div className="grid gap-4 lg:grid-cols-[minmax(300px,1fr)_1.5fr]">
        <Section title="Hoje">
          {!u && !error ? <Spinner /> : (
            <Anel parte={u ? u.todayMs / limite : 0} alerta={passou}>
              <span className="font-mono text-4xl font-semibold tabular-nums">{duracao(u?.todayMs ?? 0)}</span>
              <span className={cn("mt-1 text-xs", passou ? "text-bad" : "text-muted")}>{!u ? "sem dados agora" : passou ? `passou ${duracao(-resta)}` : `restam ${duracao(resta)}`}</span>
            </Anel>
          )}
          <label className="mt-5 block"><span className="flex justify-between text-sm"><span className="text-muted">Meta por dia</span><span className="font-mono">{duracao(limite)}</span></span>
            <input type="range" min={30} max={600} step={15} value={meta} onChange={(e) => setMeta(Number(e.target.value))} className="mt-2 w-full" /></label>
          <Button className="mt-4 w-full" disabled={fora || !u || resta < 60000} action={async () => {
            const m = Math.min(600, Math.max(1, Math.round(resta / 60000)));
            try { await apiFetch("/api/tv/sleep", { json: { minutes: m } }); notify(`Desliga às ${daqui(m)}, quando a meta acabar`); } catch (e) { notify((e as Error).message, "error"); }
          }}><Power className="h-4 w-4" /> Desligar quando a meta acabar</Button>
        </Section>
        <div className="space-y-4">
          <Section title="Últimas quatro semanas" desc={contaveis.length ? `Dentro da meta em ${dentro} de ${contaveis.length} dias.` : undefined}>
            {error && !u ? <Empty>{error}</Empty> : (
              <div className="grid grid-cols-7 gap-1.5">
                {(u?.perDay ?? Array.from({ length: 28 }, (_, i) => ({ day: String(i), ms: -1 }))).map((d, i) => {
                  const p = d.ms / limite;
                  return (
                    <div key={d.day} title={d.ms < 0 ? undefined : `${new Date(`${d.day}T12:00:00`).toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "2-digit" })}: ${duracao(d.ms)}`} className="tv-entra relative h-14 overflow-hidden rounded-md bg-raised" style={{ animationDelay: `${i * 10}ms` }}>
                      <span className={cn("absolute inset-x-0 bottom-0", p > 1 ? "bg-bad/70" : "bg-accent/70")} style={{ height: `${Math.min(1, Math.max(0, p)) * 100}%` }} />
                      {d.ms >= 0 && <span className="absolute left-1.5 top-1 font-mono text-[10px] text-fg/80">{d.day.slice(8)}</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </Section>
          <Section title="Recado na tela, todo dia" desc="Aparece por cima do que estiver passando. Depois, mude ou pause na Agenda.">
            <div className="grid gap-3 sm:grid-cols-[120px_1fr_auto] sm:items-end">
              <label><Label>Hora</Label><Input type="time" value={hora} onChange={(e) => setHora(e.target.value)} /></label>
              <label><Label>Recado</Label><Input value={recado} maxLength={120} onChange={(e) => setRecado(e.target.value)} /></label>
              <Button variant="primary" disabled={fora || !hora || !recado.trim()} action={async () => {
                try {
                  await apiFetch("/api/macros", { json: { id: "aviso-limite", name: "Recado do limite", steps: [{ kind: "request", uri: "ssap://system.notifications/createToast", payload: { message: recado.trim() }, label: "Aviso na tela" }] } });
                  await apiFetch("/api/schedules", { json: { id: "aviso-limite", macroId: "aviso-limite", time: hora, days: [0, 1, 2, 3, 4, 5, 6], enabled: true } });
                  notify(`Recado marcado para as ${hora}`);
                } catch (e) { notify((e as Error).message, "error"); }
              }}><BellRing className="h-4 w-4" /> Marcar</Button>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}
