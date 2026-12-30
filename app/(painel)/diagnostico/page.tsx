"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, Check, Copy, Minus, RefreshCw, X } from "lucide-react";
import { useTv, type TvState } from "@/components/tv-provider";
import { Button, PageHeader, Section, Spinner } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";

type Etapa = { nome: string; estado: "ok" | "erro" | "pulou" | "rodando"; ms?: number; diz: string; faca?: string };
type Ponte = { mode: "local" | "remote"; online?: boolean; latencyMs?: number; publishedAt?: number };

export default function DiagnosticoPage() {
  const { notify, casa } = useTv();
  const [etapas, setEtapas] = useState<Etapa[]>([]);
  const [rodando, setRodando] = useState(false);
  const [pings, setPings] = useState<number[]>([]);

  const testar = useCallback(async () => {
    setRodando(true);
    const feitas: Etapa[] = [];
    const passo = async (nome: string, faz: () => Promise<Omit<Etapa, "nome" | "estado" | "ms">>, faca: string) => {
      if (feitas.some((e) => e.estado === "erro")) { feitas.push({ nome, estado: "pulou", diz: "Depende do passo anterior" }); return setEtapas([...feitas]); }
      setEtapas([...feitas, { nome, estado: "rodando", diz: "Testando" }]);
      const t = performance.now();
      try { const r = await faz(); feitas.push({ nome, estado: "ok", ms: Math.round(performance.now() - t), ...r }); }
      catch (e) { feitas.push({ nome, estado: "erro", ms: Math.round(performance.now() - t), diz: (e as Error).message, faca }); }
      setEtapas([...feitas]);
    };
    await passo("Este aparelho", async () => { if (!navigator.onLine) throw new Error("Sem rede"); return { diz: "Conectado a uma rede" }; }, "Confira o Wi-Fi ou os dados móveis.");
    await passo("O site", async () => { await apiFetch("/api/auth"); return { diz: location.host }; }, "Recarregue a página. Se continuar, o endereço pode estar fora do ar.");
    await passo("O computador de casa", async () => {
      const b = await apiFetch<Ponte>("/api/bridge");
      if (b.mode === "local") return { diz: "Você já está na rede de casa" };
      if (!b.online) throw new Error(b.publishedAt ? `Não responde. Último endereço publicado em ${new Date(b.publishedAt).toLocaleString("pt-BR")}` : "Nenhuma ponte aberta");
      return { diz: `Responde em ${b.latencyMs} ms` };
    }, "Ligue o Mac e, na pasta do projeto, rode npm run casa. Ele abre o servidor e a ponte.");
    let tv: TvState | undefined;
    await passo("O servidor da TV", async () => { tv = await apiFetch<TvState>("/api/tv/status"); return { diz: `Fala com ${tv.name}, em ${tv.ip}` }; }, "O computador responde, mas o servidor não. Rode npm run casa de novo.");
    await passo("A TV", async () => { if (tv?.status !== "connected") throw new Error(tv?.status === "pairing" ? "Esperando você aceitar o pedido na tela" : tv?.error ?? "Desligada ou fora da rede"); return { diz: tv.model ? `Modelo ${tv.model}` : "Conectada" }; }, "Ligue a TV pelo controle. Se estiver ligada, confira em Sistema se o endereço dela mudou.");
    await passo("Ida e volta de um comando", async () => { await apiFetch("/api/tv/request", { json: { uri: "ssap://audio/getVolume" } }); return { diz: "A TV respondeu ao pedido de volume" }; }, "Desligue a TV da tomada por 10 segundos e ligue de novo.");
    setRodando(false);
  }, []);
  useEffect(() => { const t = setTimeout(testar, 0); return () => clearTimeout(t); }, [testar]);

  const medir = async () => {
    const l: number[] = [];
    setPings([]);
    for (let i = 0; i < 20; i++) {
      const t = performance.now();
      try { await apiFetch(casa === "ok" ? "/api/tv/status" : "/api/auth"); } catch (e) { notify((e as Error).message, "error"); return; }
      l.push(Math.round(performance.now() - t));
      setPings([...l]);
    }
  };
  const ord = [...pings].sort((a, b) => a - b);
  const max = Math.max(1, ...pings);
  const parou = etapas.find((e) => e.estado === "erro");

  return (
    <>
      <PageHeader title="Diagnóstico" desc="O caminho do comando, do seu aparelho até a TV." actions={
        <>
          <Button size="sm" variant="ghost" disabled={rodando || !etapas.length} action={async () => { await navigator.clipboard.writeText(etapas.map((e) => `${e.nome}: ${e.estado}${e.ms !== undefined ? ` (${e.ms} ms)` : ""}, ${e.diz}`).join("\n")); notify("Resultado copiado"); }}><Copy className="h-4 w-4" /> Copiar</Button>
          <Button size="sm" disabled={rodando} onClick={testar}><RefreshCw className={cn("h-4 w-4", rodando && "animate-spin")} /> Testar de novo</Button>
        </>
      } />
      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <Section title={rodando ? "Testando" : parou ? `Parou em: ${parou.nome.toLowerCase()}` : etapas.length ? "Tudo respondendo" : "Pronto para testar"}>
          <ol>
            {etapas.map((e, i) => (
              <li key={e.nome} className="tv-entra relative flex gap-4 pb-6 last:pb-0">
                {i < etapas.length - 1 && <span className={cn("absolute bottom-0 left-4 top-9 w-px", e.estado === "ok" ? "bg-ok/50" : "bg-line")} />}
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full border", e.estado === "ok" ? "border-ok/40 text-ok" : e.estado === "erro" ? "border-bad/50 bg-bad/10 text-bad" : "border-line text-dim")}>
                  {e.estado === "ok" ? <Check className="h-4 w-4" /> : e.estado === "erro" ? <X className="h-4 w-4" /> : e.estado === "rodando" ? <Spinner /> : <Minus className="h-4 w-4" />}
                </span>
                <div className="min-w-0 flex-1 pt-1">
                  <div className="flex items-baseline justify-between gap-3"><span className={cn("text-sm font-medium", e.estado === "pulou" && "text-dim")}>{e.nome}</span>{e.estado === "ok" && <span className="font-mono text-xs text-dim">{e.ms} ms</span>}</div>
                  <p className="break-words text-sm text-muted">{e.diz}</p>
                  {e.faca && <p className="mt-2 rounded-md border border-line bg-raised px-3 py-2 text-sm">{e.faca}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Section>
        <Section className="self-start" title="Rapidez" desc={casa === "ok" ? "20 idas e voltas até o servidor de casa." : "Com a casa fora do ar, mede só até o site."} actions={<Button size="sm" action={medir}><Activity className="h-4 w-4" /> Medir</Button>}>
          <div className="flex h-36 items-end gap-1 border-b border-line">
            {Array.from({ length: 20 }, (_, i) => <span key={i} title={pings[i] ? `${pings[i]} ms` : undefined} className={cn("flex-1 rounded-t transition-[height] duration-300", pings[i] ? "bg-accent/85" : "bg-raised")} style={{ height: pings[i] ? `${Math.max(4, (pings[i] / max) * 100)}%` : "4%" }} />)}
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
            {([["Melhor", ord[0]], ["No meio", ord[Math.floor(ord.length / 2)]], ["Pior", ord.at(-1)]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted">{k}</dt><dd className="font-mono text-lg tabular-nums">{v === undefined ? "sem" : `${v} ms`}</dd></div>)}
          </dl>
        </Section>
      </div>
    </>
  );
}
