"use client";

import { useState } from "react";
import { RefreshCw, Table2 } from "lucide-react";
import { useAppNames } from "@/components/use-apps";
import { Button, Empty, PageHeader, Section, Spinner } from "@/components/ui";
import { cn } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Stats = {
  days: number;
  totalMs: number;
  todayMs: number;
  avgPerDayMs: number;
  sessions: number;
  perDay: Array<{ day: string; ms: number }>;
  perHour: Array<{ hour: number; ms: number }>;
  perApp: Array<{ app: string; ms: number; count: number }>;
  today: Array<{ app: string; start: number; end: number }>;
  trackingSince: number;
};

const RANGES = [7, 30, 90];

const fmtDur = (ms: number) => {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  const h = Math.floor(m / 60);
  return `${h}h${String(m % 60).padStart(2, "0")}`;
};

export default function StatsPage() {
  const [days, setDays] = useState(7);
  const st = useFetch<Stats>(`/api/stats?dias=${days}`);
  const names = useAppNames();
  const d = st.data;

  return (
    <>
      <PageHeader
        title="Estatísticas de uso"
        desc={d ? `Registrando desde ${new Date(d.trackingSince).toLocaleDateString("pt-BR")}, enquanto o servidor de casa estiver ligado.` : "Quanto a TV fica ligada e no quê."}
        actions={
          <>
            <div className="flex rounded-md border border-line p-0.5">
              {RANGES.map((r) => (
                <button key={r} onClick={() => setDays(r)} className={cn("rounded px-2.5 py-1 text-xs", days === r ? "bg-raised text-fg" : "text-muted hover:text-fg")}>
                  {r} dias
                </button>
              ))}
            </div>
            <Button size="sm" variant="ghost" action={st.reload} aria-label="Atualizar"><RefreshCw className="h-4 w-4" /></Button>
          </>
        }
      />
      {!d ? (
        st.error ? <Empty>{st.error}</Empty> : <Spinner />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Kpi label="Hoje" value={fmtDur(d.todayMs)} />
            <Kpi label="Média por dia" value={fmtDur(d.avgPerDayMs)} />
            <Kpi label={`Total em ${d.days} dias`} value={fmtDur(d.totalMs)} />
            <Kpi label="Sessões" value={String(d.sessions)} hint="trocas de app ou de entrada" />
          </div>

          <div className="grid gap-4 xl:grid-cols-2">
            <Section title="Tempo ligada por dia">
              <DayBars data={d.perDay} />
            </Section>
            <Section title="Horários de uso" desc="Soma do período, por hora do dia.">
              <HourBars data={d.perHour} />
            </Section>
          </div>

          <div className="grid gap-4 xl:grid-cols-[1fr_1fr]">
            <AppRanking data={d.perApp} names={names} total={d.totalMs} />
            <Section title="Hoje, hora a hora" desc="Cada faixa é um app ou entrada.">
              <Timeline data={d.today} names={names} />
            </Section>
          </div>
        </div>
      )}
    </>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="text-xs text-muted">{label}</div>
      <div className="mt-1 font-mono text-2xl font-semibold tabular-nums">{value}</div>
      {hint && <div className="mt-0.5 text-[11px] text-dim">{hint}</div>}
    </div>
  );
}

/** Dica flutuante compartilhada pelos gráficos. */
function useTip() {
  const [tip, setTip] = useState<{ x: number; y: number; text: string } | null>(null);
  const bind = (text: string) => ({
    onMouseEnter: (e: React.MouseEvent) => setTip({ x: e.clientX, y: e.clientY, text }),
    onMouseMove: (e: React.MouseEvent) => setTip({ x: e.clientX, y: e.clientY, text }),
    onMouseLeave: () => setTip(null),
    onTouchStart: (e: React.TouchEvent) => setTip({ x: e.touches[0].clientX, y: e.touches[0].clientY, text }),
  });
  const node = tip && (
    <div className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-[calc(100%+10px)] whitespace-nowrap rounded-md border border-line bg-raised px-2.5 py-1.5 text-xs text-fg shadow-lg" style={{ left: tip.x, top: tip.y }}>
      {tip.text}
    </div>
  );
  return { bind, node };
}

function DayBars({ data }: { data: Stats["perDay"] }) {
  const { bind, node } = useTip();
  const max = Math.max(...data.map((x) => x.ms), 1);
  const dense = data.length > 14;
  return (
    <div>
      <div className="flex h-44 items-end gap-0.5 border-b border-line">
        {data.map((x) => {
          const date = new Date(x.day + "T12:00:00");
          const label = date.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit" });
          return (
            <div key={x.day} className="group flex h-full flex-1 items-end justify-center" {...bind(`${label}: ${fmtDur(x.ms)}`)}>
              <div className="w-full max-w-10 rounded-t-[4px] bg-accent/85 group-hover:bg-accent" style={{ height: `${(x.ms / max) * 100}%`, minHeight: x.ms ? 2 : 0 }} />
            </div>
          );
        })}
      </div>
      <div className="mt-1.5 flex gap-0.5">
        {data.map((x, i) => (
          <div key={x.day} className="flex-1 text-center text-[10px] text-dim">
            {!dense || i % 5 === 0 || i === data.length - 1 ? new Date(x.day + "T12:00:00").toLocaleDateString("pt-BR", dense ? { day: "2-digit", month: "2-digit" } : { weekday: "short" }) : ""}
          </div>
        ))}
      </div>
      {node}
    </div>
  );
}

function HourBars({ data }: { data: Stats["perHour"] }) {
  const { bind, node } = useTip();
  const max = Math.max(...data.map((x) => x.ms), 1);
  return (
    <div>
      <div className="flex h-44 items-end gap-0.5 border-b border-line">
        {data.map((x) => (
          <div key={x.hour} className="group flex h-full flex-1 items-end" {...bind(`${String(x.hour).padStart(2, "0")}h: ${fmtDur(x.ms)}`)}>
            <div className="w-full rounded-t-[4px] bg-accent/85 group-hover:bg-accent" style={{ height: `${(x.ms / max) * 100}%`, minHeight: x.ms ? 2 : 0 }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex text-[10px] text-dim">
        {data.map((x) => <div key={x.hour} className="flex-1 text-center">{x.hour % 6 === 0 ? `${x.hour}h` : ""}</div>)}
      </div>
      {node}
    </div>
  );
}

function AppRanking({ data, names, total }: { data: Stats["perApp"]; names: Record<string, string>; total: number }) {
  const [table, setTable] = useState(false);
  const { bind, node } = useTip();
  const top = data.slice(0, 10);
  const max = Math.max(...top.map((x) => x.ms), 1);
  return (
    <Section
      title="O que mais passa na TV"
      actions={<Button size="sm" variant="ghost" onClick={() => setTable((t) => !t)}><Table2 className="h-4 w-4" /> {table ? "Gráfico" : "Tabela"}</Button>}
    >
      {data.length === 0 ? (
        <Empty>Ainda sem dados. Deixe o servidor rodando enquanto usa a TV.</Empty>
      ) : table ? (
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted"><tr><th className="pb-2 font-medium">App ou entrada</th><th className="pb-2 text-right font-medium">Tempo</th><th className="pb-2 text-right font-medium">%</th><th className="pb-2 text-right font-medium">Sessões</th></tr></thead>
          <tbody className="divide-y divide-line">
            {data.map((x) => (
              <tr key={x.app}><td className="py-1.5">{names[x.app] ?? x.app}</td><td className="py-1.5 text-right font-mono tabular-nums">{fmtDur(x.ms)}</td><td className="py-1.5 text-right font-mono tabular-nums text-muted">{total ? Math.round((x.ms / total) * 100) : 0}%</td><td className="py-1.5 text-right font-mono tabular-nums text-muted">{x.count}</td></tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="space-y-2.5">
          {top.map((x) => (
            <div key={x.app} {...bind(`${names[x.app] ?? x.app}: ${fmtDur(x.ms)} em ${x.count} sessões`)}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="truncate">{names[x.app] ?? x.app}</span>
                <span className="ml-3 shrink-0 font-mono text-xs tabular-nums text-muted">{fmtDur(x.ms)}</span>
              </div>
              <div className="h-2 rounded-r-[4px] bg-raised">
                <div className="h-full rounded-r-[4px] bg-accent/85" style={{ width: `${(x.ms / max) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}
      {node}
    </Section>
  );
}

function Timeline({ data, names }: { data: Stats["today"]; names: Record<string, string> }) {
  const { bind, node } = useTip();
  const [nowMs] = useState(() => Date.now());
  const now = new Date(nowMs);
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const span = 24 * 3600_000;
  const hm = (t: number) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  if (!data.length) return <Empty>A TV ainda não foi usada hoje.</Empty>;
  return (
    <div>
      <div className="relative h-9 rounded bg-raised">
        {data.map((s, i) => (
          <div
            key={i}
            className="absolute top-0 h-full border-x border-surface bg-accent/80 hover:bg-accent"
            style={{ left: `${((s.start - dayStart) / span) * 100}%`, width: `max(2px, ${((s.end - s.start) / span) * 100}%)` }}
            {...bind(`${names[s.app] ?? s.app}: ${hm(s.start)} às ${hm(s.end)} (${fmtDur(s.end - s.start)})`)}
          />
        ))}
        <div className="absolute top-[-4px] h-[calc(100%+8px)] w-0.5 bg-fg/70" style={{ left: `${((nowMs - dayStart) / span) * 100}%` }} title="Agora" />
      </div>
      <div className="mt-1.5 flex justify-between text-[10px] text-dim">
        {[0, 6, 12, 18, 24].map((h) => <span key={h}>{h}h</span>)}
      </div>
      <ul className="mt-3 max-h-40 space-y-1 overflow-y-auto text-xs">
        {[...data].reverse().map((s, i) => (
          <li key={i} className="flex justify-between gap-3 text-muted">
            <span className="truncate text-fg">{names[s.app] ?? s.app}</span>
            <span className="shrink-0 font-mono tabular-nums">{hm(s.start)} a {hm(s.end)}</span>
          </li>
        ))}
      </ul>
      {node}
    </div>
  );
}
