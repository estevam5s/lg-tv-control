"use client";

import { useEffect, useState } from "react";
import { CircleStop, Play, ShieldCheck } from "lucide-react";
import { LiveView } from "@/components/live-view";
import { useTv } from "@/components/tv-provider";
import { Button, Empty, Input, Label, PageHeader, Section, Spinner, Textarea } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";

type Step = { n: number; at: number; observation: string; focused: string | null; action: string; button: string | null; reason: string; blocked?: string; hasFrame: boolean };
type State = { status: "idle" | "running" | "done" | "failed" | "stopped"; goal: string; maxSteps: number; summary: string | null; enabled: boolean; steps: Step[] };

const EXAMPLES = [
  "Mude o modo de imagem para Cinema",
  "Desligue o Modo Eye Comfort",
  "Ative o timer para desligar a TV em 60 minutos",
  "Mude a saída de som para os alto-falantes da TV",
  "Desligue a Proteção de Tela",
];

const STATUS: Record<State["status"], { label: string; cls: string }> = {
  idle: { label: "Parado", cls: "text-muted" },
  running: { label: "Navegando na TV", cls: "text-accent" },
  done: { label: "Concluído", cls: "text-ok" },
  failed: { label: "Não concluiu", cls: "text-warn" },
  stopped: { label: "Parado por você", cls: "text-muted" },
};

export default function PilotPage() {
  const { notify } = useTv();
  const [st, setSt] = useState<State | null>(null);
  const [goal, setGoal] = useState("");
  const [max, setMax] = useState(25);

  useEffect(() => {
    let alive = true;
    const tick = () => apiFetch<State>("/api/autopilot").then((s) => alive && setSt(s)).catch(() => {});
    tick();
    const t = setInterval(tick, 1500);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const running = st?.status === "running";

  return (
    <>
      <PageHeader title="Piloto automático" desc="Diga o que quer mudar na TV. A IA navega pelos menus com as teclas do controle, conferindo a tela a cada passo." />
      {!st ? <Spinner /> : (
        <div className="grid gap-4 xl:grid-cols-[420px_1fr]">
          <div className="space-y-4">
            <Section title="Objetivo">
              {!st.enabled && (
                <p className="mb-3 rounded-md border border-warn/30 bg-warn/5 p-3 text-xs leading-relaxed text-warn">
                  Precisa de ANTHROPIC_API_KEY no arquivo .env.local deste computador (e reiniciar o servidor). Cada passo é uma chamada paga à API.
                </p>
              )}
              <form
                className="space-y-3"
                onSubmit={async (e) => {
                  e.preventDefault();
                  try {
                    setSt(await apiFetch<State>("/api/autopilot", { json: { goal, maxSteps: max } }));
                  } catch (err) {
                    notify((err as Error).message, "error");
                  }
                }}
              >
                <Textarea rows={3} value={goal} onChange={(e) => setGoal(e.target.value)} placeholder="Ex.: mude o modo de imagem para Cinema" disabled={running} />
                <div className="flex flex-wrap gap-1.5">
                  {EXAMPLES.map((x) => (
                    <button type="button" key={x} onClick={() => setGoal(x)} disabled={running} className="rounded-md border border-line px-2 py-1 text-[11px] text-muted hover:bg-raised hover:text-fg disabled:opacity-50">{x}</button>
                  ))}
                </div>
                <div className="flex items-end gap-3">
                  <label className="w-32"><Label>Máx. de passos</Label><Input type="number" min={3} max={60} value={max} onChange={(e) => setMax(Number(e.target.value))} disabled={running} /></label>
                  {running ? (
                    <Button type="button" variant="danger" className="flex-1" action={async () => setSt(await apiFetch<State>("/api/autopilot", { method: "DELETE" }))}>
                      <CircleStop className="h-4 w-4" /> Parar
                    </Button>
                  ) : (
                    <Button type="submit" variant="primary" className="flex-1" disabled={!st.enabled || !goal.trim()}>
                      <Play className="h-4 w-4" /> Executar na TV
                    </Button>
                  )}
                </div>
              </form>
            </Section>

            <Section title="Travas de segurança" actions={<ShieldCheck className="h-4 w-4 text-ok" />}>
              <ul className="space-y-1.5 text-xs leading-relaxed text-muted">
                <li>Só teclas de navegação; as teclas numéricas ficam bloqueadas, então nunca digita senha.</li>
                <li>OK é recusado no servidor quando o item em foco fala em restaurar, redefinir, senha, segurança, atualização de software, concordar com tudo ou excluir conta.</li>
                <li>Uma tecla por passo, com nova captura depois de cada uma.</li>
                <li>Limite de passos e botão Parar a qualquer momento.</li>
              </ul>
            </Section>

            <LiveView compact />
          </div>

          <Section
            title="Passo a passo"
            desc={st.goal ? `"${st.goal}"` : undefined}
            actions={<span className={cn("flex items-center gap-1.5 text-xs", STATUS[st.status].cls)}>{running && <Spinner className="h-3 w-3" />}{STATUS[st.status].label}</span>}
          >
            {st.summary && (
              <div className={cn("mb-3 rounded-md border px-3 py-2 text-sm", st.status === "done" ? "border-ok/30 bg-ok/5" : "border-warn/30 bg-warn/5")}>{st.summary}</div>
            )}
            {st.steps.length === 0 ? (
              <Empty>{running ? "Olhando a tela da TV..." : "Nenhuma execução ainda."}</Empty>
            ) : (
              <ol className="space-y-2">
                {[...st.steps].reverse().map((s) => (
                  <li key={s.n} className={cn("flex gap-3 rounded-md border p-2", s.blocked ? "border-bad/40 bg-bad/5" : "border-line")}>
                    {s.hasFrame && <img src={`/api/autopilot/frame?n=${s.n}`} alt={`Tela no passo ${s.n}`} className="aspect-video w-36 shrink-0 rounded border border-line object-cover" loading="lazy" />}
                    <div className="min-w-0 text-sm">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs text-dim">#{s.n}</span>
                        <span className="rounded border border-line px-1.5 py-0.5 font-mono text-[11px]">{s.action === "press" ? s.button : s.action}</span>
                        {s.focused && <span className="truncate text-xs text-muted">foco: {s.focused}</span>}
                      </div>
                      <p className="mt-1 text-muted">{s.reason}</p>
                      {s.blocked && <p className="mt-1 text-xs text-bad">Bloqueado: {s.blocked}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Section>
        </div>
      )}
    </>
  );
}
