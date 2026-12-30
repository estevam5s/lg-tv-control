"use client";

import { useState } from "react";
import { Copy, Download, Printer } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useAppNames } from "@/components/use-apps";
import { Button, Empty, PageHeader, Section, Spinner } from "@/components/ui";
import { cn } from "@/lib/client";
import { DIAS, duracao, type Uso } from "@/lib/formato";
import { useFetch } from "@/lib/use-fetch";

const soma = (l: { ms: number }[]) => l.reduce((t, x) => t + x.ms, 0);
const dataDe = (d: string) => new Date(`${d}T12:00:00`);
const curta = (d: string) => dataDe(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });

export default function RelatorioPage() {
  const { notify } = useTv();
  const nomes = useAppNames();
  const [dias, setDias] = useState(7);
  // busca o dobro de dias para comparar com o período anterior; a lista de apps é só do período
  const dobro = useFetch<Uso>(`/api/stats?dias=${dias * 2}`);
  const atual = useFetch<Uso>(`/api/stats?dias=${dias}`);
  const d = dobro.data?.perDay, u = atual.data;

  const agora = d?.slice(-dias) ?? [], antes = d?.slice(0, -dias) ?? [];
  const tot = soma(agora), totAntes = soma(antes);
  const muda = totAntes ? Math.round(((tot - totAntes) / totAntes) * 100) : null;
  const cheio = [...agora].sort((a, b) => b.ms - a.ms)[0];
  const semTv = agora.filter((x) => x.ms < 60000).length;
  const max = Math.max(1, ...agora.map((x) => x.ms), ...antes.map((x) => x.ms));
  const semana = DIAS.map((n, i) => { const l = agora.filter((x) => dataDe(x.day).getDay() === i); return { n, ms: l.length ? soma(l) / l.length : 0 }; });
  const maxSem = Math.max(1, ...semana.map((s) => s.ms));
  const pico = u && [...u.perHour].sort((a, b) => b.ms - a.ms)[0];

  const texto = () => [
    `TV, últimos ${dias} dias`, `Total: ${duracao(tot)}, média de ${duracao(tot / dias)} por dia`,
    muda !== null && `Período anterior: ${duracao(totAntes)} (${muda > 0 ? "+" : ""}${muda}%)`,
    cheio?.ms > 0 && `Dia com mais TV: ${curta(cheio.day)}, ${duracao(cheio.ms)}`,
    "", ...(u?.perApp.slice(0, 5).map((a) => `${nomes[a.app] ?? a.app}: ${duracao(a.ms)}`) ?? []),
  ].filter((x) => x !== false && x !== undefined).join("\n");

  const planilha = () => {
    const c = (v: string) => `"${v.replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`;
    const linhas = ["dia;minutos", ...agora.map((x) => `${x.day};${Math.round(x.ms / 60000)}`), "", "app;minutos;sessoes", ...(u?.perApp.map((a) => `${c(nomes[a.app] ?? a.app)};${Math.round(a.ms / 60000)};${a.count}`) ?? [])];
    const url = URL.createObjectURL(new Blob(["\uFEFF" + linhas.join("\n")], { type: "text/csv;charset=utf-8" }));
    const l = document.createElement("a");
    l.href = url; l.download = `tv-${dias}-dias-${agora.at(-1)?.day}.csv`; l.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <>
      <PageHeader title="Relatório" desc="O período de agora contra o anterior, do mesmo tamanho." actions={
        <div className="flex flex-wrap gap-2 print:hidden">
          <div className="flex rounded-md border border-line p-0.5">{[7, 14, 30, 45].map((n) => <button key={n} aria-pressed={dias === n} onClick={() => setDias(n)} className={cn("rounded px-2.5 py-1 text-xs", dias === n ? "bg-raised text-fg" : "text-muted hover:text-fg")}>{n} dias</button>)}</div>
          <Button size="sm" disabled={!u} action={async () => { await navigator.clipboard.writeText(texto()); notify("Resumo copiado"); }}><Copy className="h-4 w-4" /> Copiar</Button>
          <Button size="sm" disabled={!u || !d} onClick={planilha}><Download className="h-4 w-4" /> Planilha</Button>
          <Button size="sm" variant="ghost" disabled={!u} onClick={() => window.print()} aria-label="Imprimir"><Printer className="h-4 w-4" /></Button>
        </div>
      } />
      {!d || !u ? (dobro.error ?? atual.error ? <Empty>{dobro.error ?? atual.error}</Empty> : <Spinner />) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Section className="lg:col-span-2" title={`${duracao(tot)} de TV`} desc={muda === null ? "Ainda não há período anterior para comparar." : `${muda > 0 ? "Subiu" : muda < 0 ? "Caiu" : "Igual"} ${muda ? `${Math.abs(muda)}% ` : ""}contra ${duracao(totAntes)} do período anterior.`}>
            <div className="flex h-56 items-end gap-1 border-b border-line">
              {agora.map((x, i) => (
                <div key={x.day} title={`${curta(x.day)}: ${duracao(x.ms)}. Antes: ${duracao(antes[i]?.ms ?? 0)}`} className="group flex h-full flex-1 items-end justify-center gap-px">
                  <span className="tv-barra w-full max-w-5 rounded-t bg-hover" style={{ height: `${((antes[i]?.ms ?? 0) / max) * 100}%` }} />
                  <span className="tv-barra w-full max-w-5 rounded-t bg-accent/85 group-hover:bg-accent" style={{ height: `${(x.ms / max) * 100}%`, animationDelay: `${i * 18}ms` }} />
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-1 text-center font-mono text-[10px] text-dim">{agora.map((x, i) => <span key={x.day} className="flex-1 overflow-visible whitespace-nowrap">{dias <= 14 || i % 7 === 0 ? curta(x.day) : ""}</span>)}</div>
            <p className="mt-3 flex gap-4 text-xs text-muted"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-accent" /> agora</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-sm bg-hover" /> antes</span></p>
          </Section>
          <Section title="Em poucas palavras">
            <dl className="space-y-4 text-sm">
              {([["Média por dia", duracao(tot / dias)], ["Dia com mais TV", cheio?.ms ? `${curta(cheio.day)}, ${duracao(cheio.ms)}` : "nenhum"], ["Dias sem TV", String(semTv)], ["Hora mais comum", pico?.ms ? `${pico.hour}h às ${pico.hour + 1}h` : "sem dados"], ["Trocas de app", String(u.sessions)]] as const).map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-3"><dt className="text-muted">{k}</dt><dd className="text-right font-mono tabular-nums">{v}</dd></div>
              ))}
            </dl>
          </Section>
          <Section title="Dia da semana" desc="Média de cada um.">
            <div className="space-y-2.5">{semana.map((s) => <div key={s.n} className="flex items-center gap-3 text-sm"><span className="w-8 text-muted">{s.n}</span><span className="h-2.5 flex-1 rounded bg-raised"><span className="block h-full rounded bg-accent/85 transition-[width] duration-700" style={{ width: `${(s.ms / maxSem) * 100}%` }} /></span><span className="w-16 text-right font-mono text-xs text-muted">{duracao(s.ms)}</span></div>)}</div>
          </Section>
          <Section className="lg:col-span-2" title="Onde o tempo foi">
            {u.perApp.length === 0 ? <Empty>Sem uso registrado no período.</Empty> : (
              <table className="w-full text-sm"><tbody className="divide-y divide-line">{u.perApp.slice(0, 8).map((a) => <tr key={a.app}><td className="max-w-0 truncate py-2">{nomes[a.app] ?? a.app}</td><td className="w-24 py-2 text-right font-mono tabular-nums">{duracao(a.ms)}</td><td className="w-16 py-2 text-right font-mono text-muted">{Math.round((a.ms / (u.totalMs || 1)) * 100)}%</td></tr>)}</tbody></table>
            )}
          </Section>
        </div>
      )}
    </>
  );
}
