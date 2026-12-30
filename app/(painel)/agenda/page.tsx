"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { Button, Empty, Input, Label, PageHeader, Section, Select } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";
import { DIAS, proximas, type Horario } from "@/lib/formato";
import { useFetch } from "@/lib/use-fetch";

type Macro = { id: string; name: string };
const ATALHOS: [string, number[]][] = [["Todo dia", [0, 1, 2, 3, 4, 5, 6]], ["Dias úteis", [1, 2, 3, 4, 5]], ["Fim de semana", [0, 6]]];
const falta = (ms: number) => { const m = Math.max(1, Math.round(ms / 60000)); return m < 60 ? `em ${m} min` : m < 1440 ? `em ${Math.floor(m / 60)} h ${m % 60 ? `e ${m % 60} min` : ""}` : `em ${Math.round(m / 1440)} d`; };

export default function AgendaPage() {
  const { notify, casa } = useTv();
  const macros = useFetch<Macro[]>("/api/macros");
  const horas = useFetch<Horario[]>("/api/schedules");
  const [agora, setAgora] = useState<Date>();
  const [novo, setNovo] = useState({ macroId: "", time: "22:30", days: [0, 1, 2, 3, 4, 5, 6] });
  const [marcado, setMarcado] = useState<string>();
  useEffect(() => {
    const bate = () => setAgora(new Date());
    const p = setTimeout(bate, 0);
    const t = setInterval(bate, 30000);
    return () => { clearTimeout(p); clearInterval(t); };
  }, []);

  const nome = (id: string) => macros.data?.find((m) => m.id === id)?.name ?? "Automação apagada";
  const lista = horas.data ?? [];
  const seguintes = agora ? proximas(lista, agora) : [];
  const envia = async (corpo: Partial<Horario>, ok: string) => {
    try { await apiFetch("/api/schedules", { json: corpo }); await horas.reload(); notify(ok); } catch (e) { notify((e as Error).message, "error"); }
  };
  const minuto = agora ? agora.getHours() * 60 + agora.getMinutes() : 0;

  return (
    <>
      <PageHeader title="Agenda" desc="Tudo que a TV faz sozinha durante a semana." />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <Section title="A semana" desc="Cada marca é uma hora em que algo roda.">
          <div className="space-y-1.5">
            <div className="ml-12 flex justify-between font-mono text-[10px] text-dim">{[0, 6, 12, 18, 24].map((h) => <span key={h}>{h}h</span>)}</div>
            {DIAS.map((d, i) => {
              const hoje = agora?.getDay() === i;
              return (
                <div key={d} className="flex items-center gap-2">
                  <span className={cn("w-10 shrink-0 text-sm", hoje ? "font-semibold text-accent" : "text-muted")}>{d}</span>
                  <div className="relative h-10 flex-1 overflow-hidden rounded-md bg-raised" style={{ backgroundImage: "linear-gradient(to right, var(--color-line) 1px, transparent 1px)", backgroundSize: "25% 100%" }}>
                    {hoje && <span className="absolute inset-y-0 left-0 bg-accent/5" style={{ width: `${(minuto / 1440) * 100}%`, borderRight: "1px solid var(--color-accent)" }} />}
                    {lista.filter((h) => h.days.includes(i)).map((h) => {
                      const [hh, mm] = h.time.split(":").map(Number);
                      return (
                        <button key={h.id} onClick={() => setMarcado(marcado === h.id ? undefined : h.id)} title={`${h.time}, ${nome(h.macroId)}${h.enabled ? "" : " (pausado)"}`} aria-label={`${d} ${h.time}, ${nome(h.macroId)}`}
                          className={cn("absolute top-1/2 h-7 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all hover:h-9", !h.enabled ? "bg-dim/60" : "bg-accent", marcado === h.id && "h-9 w-3 ring-2 ring-fg")}
                          style={{ left: `clamp(6px, ${((hh * 60 + mm) / 1440) * 100}%, calc(100% - 6px))` }} />
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-5 divide-y divide-line border-t border-line">
            {horas.error && !horas.data ? <div className="pt-4"><Empty>{horas.error}</Empty></div> : horas.data && lista.length === 0 ? <div className="pt-4"><Empty>Nada marcado ainda.</Empty></div> : [...lista].sort((a, b) => a.time.localeCompare(b.time)).map((h) => (
              <div key={h.id} className={cn("flex flex-wrap items-center gap-x-4 gap-y-1 py-3 transition-colors", marcado === h.id && "bg-accent/5")}>
                <span className={cn("font-mono text-lg tabular-nums", !h.enabled && "text-dim")}>{h.time}</span>
                <span className="min-w-0 flex-1 basis-40"><span className={cn("block truncate text-sm", !h.enabled && "text-dim")}>{nome(h.macroId)}</span><span className="text-xs text-dim">{h.days.length === 7 ? "todo dia" : [...h.days].sort().map((x) => DIAS[x]).join(", ")}</span></span>
                <button role="switch" aria-checked={h.enabled} aria-label="Ligado" onClick={() => envia({ ...h, enabled: !h.enabled }, h.enabled ? "Pausado" : "Ligado de novo")} className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", h.enabled ? "bg-accent" : "bg-hover")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full transition-all", h.enabled ? "left-[22px] bg-accent-fg" : "left-0.5 bg-muted")} /></button>
                <Button size="icon" variant="ghost" aria-label="Apagar horário" action={async () => { try { await apiFetch(`/api/schedules?id=${encodeURIComponent(h.id)}`, { method: "DELETE" }); await horas.reload(); notify("Horário apagado"); } catch (e) { notify((e as Error).message, "error"); } }}><Trash2 className="h-4 w-4" /></Button>
              </div>
            ))}
          </div>
        </Section>

        <div className="space-y-4">
          <Section title="A seguir">
            {seguintes.length === 0 ? <p className="text-sm text-muted">Nada previsto para os próximos dias.</p> : (
              <ol className="space-y-3">
                {seguintes.map(({ h, quando }, i) => (
                  <li key={h.id + +quando} className="flex items-baseline gap-3 text-sm">
                    <span className={cn("h-1.5 w-1.5 shrink-0 -translate-y-0.5 rounded-full", i === 0 ? "tv-pulso bg-accent" : "bg-line")} />
                    <span className="min-w-0 flex-1 truncate">{nome(h.macroId)}</span>
                    <span className="shrink-0 font-mono text-xs text-muted">{DIAS[quando.getDay()]} {h.time}</span>
                    {i === 0 && agora && <span className="shrink-0 text-xs text-accent">{falta(+quando - +agora)}</span>}
                  </li>
                ))}
              </ol>
            )}
          </Section>
          <Section title="Novo horário">
            {macros.data?.length === 0 ? <p className="text-sm text-muted">Guarde uma <Link className="underline" href="/cenas">cena</Link> primeiro.</p> : (
              <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); envia({ ...novo, enabled: true }, "Horário marcado"); }}>
                <label className="block"><Label>O que roda</Label>
                  <Select value={novo.macroId} onChange={(e) => setNovo({ ...novo, macroId: e.target.value })}><option value="">Escolha</option>{macros.data?.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select></label>
                <label className="block"><Label>Hora</Label><Input type="time" required value={novo.time} onChange={(e) => setNovo({ ...novo, time: e.target.value })} /></label>
                <div><Label>Dias</Label>
                  <div className="grid grid-cols-7 gap-1">{DIAS.map((d, i) => { const tem = novo.days.includes(i); return <button type="button" key={d} aria-pressed={tem} onClick={() => setNovo({ ...novo, days: tem ? novo.days.filter((x) => x !== i) : [...novo.days, i] })} className={cn("rounded-md border py-2 text-xs", tem ? "border-accent/60 bg-accent/10 text-accent" : "border-line text-muted")}>{d}</button>; })}</div>
                  <div className="mt-2 flex flex-wrap gap-3">{ATALHOS.map(([n, ds]) => <button type="button" key={n} onClick={() => setNovo({ ...novo, days: ds })} className="text-xs text-muted underline-offset-4 hover:text-fg hover:underline">{n}</button>)}</div></div>
                <Button type="submit" variant="primary" className="w-full" disabled={casa === "fora" || !novo.macroId || !novo.days.length}><Plus className="h-4 w-4" /> Marcar</Button>
              </form>
            )}
          </Section>
        </div>
      </div>
    </>
  );
}
