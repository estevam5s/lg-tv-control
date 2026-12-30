"use client";

import { useEffect, useState } from "react";
import { Minus, Plus, Volume2, VolumeX } from "lucide-react";
import { Anel } from "@/components/anel";
import { SoundOutput, useVolume } from "@/components/som";
import { useTv } from "@/components/tv-provider";
import { Button, Input, Label, PageHeader, Section, Select } from "@/components/ui";
import { suave } from "@/lib/cenas";
import { apiFetch, cn } from "@/lib/client";
import { usePref } from "@/lib/pref";

const PADRAO = [{ nome: "Madrugada", v: 5 }, { nome: "Conversa", v: 10 }, { nome: "Dia a dia", v: 18 }, { nome: "Filme", v: 25 }];

export default function SomPage() {
  const { state, call, button, notify, casa } = useTv();
  const { vol, set } = useVolume();
  const [niveis, setNiveis] = usePref("lgtv:niveis", PADRAO);
  const [editar, setEditar] = useState(false);
  const [teto, setTeto] = usePref("lgtv:teto", 0);
  const [alvo, setAlvo] = useState(5);
  const [min, setMin] = useState(10);

  // teto: enquanto o painel estiver nesta tela, todo volume acima do combinado volta para ele
  useEffect(() => {
    if (teto && (state?.volume ?? 0) > teto) call("ssap://audio/setVolume", { volume: teto }, `Volume de volta ao teto, ${teto}`);
  }, [state?.volume, teto, call]);

  return (
    <>
      <PageHeader title="Som" desc="Volume, saída de áudio e os níveis que você mais usa." />
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <Section title="Volume" actions={
          <Button size="sm" variant={state?.muted ? "primary" : "default"} onClick={() => call("ssap://audio/setMute", { mute: !state?.muted })}>
            {state?.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />} {state?.muted ? "No mudo" : "Mutar"}
          </Button>
        }>
          <Anel parte={vol / 100} alerta={vol > 60}>
            <span className={cn("font-mono text-6xl font-semibold tabular-nums", state?.muted && "text-dim line-through")}>{vol}</span>
            <span className="mt-1 text-xs text-muted">de 100</span>
          </Anel>
          <input type="range" min={0} max={teto || 100} value={vol} onChange={(e) => set(Number(e.target.value))} className="mt-5 w-full" aria-label="Volume" />
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Button onClick={() => button("VOLUMEDOWN")}><Minus className="h-4 w-4" /> Baixar</Button>
            <Button onClick={() => button("VOLUMEUP")}><Plus className="h-4 w-4" /> Aumentar</Button>
          </div>
        </Section>

        <div className="space-y-4">
          <Section title="Níveis" desc="Guardados neste aparelho." actions={<Button size="sm" variant="ghost" onClick={() => setEditar(!editar)}>{editar ? "Pronto" : "Editar"}</Button>}>
            <div className="grid grid-cols-2 gap-2">
              {niveis.map((n, i) => editar ? (
                <div key={i} className="flex gap-1.5">
                  <Input aria-label="Nome do nível" value={n.nome} maxLength={20} onChange={(e) => setNiveis(niveis.map((x, j) => (j === i ? { ...x, nome: e.target.value } : x)))} />
                  <Input aria-label="Volume do nível" className="w-16 shrink-0 px-2" type="number" min={0} max={100} value={n.v} onChange={(e) => setNiveis(niveis.map((x, j) => (j === i ? { ...x, v: Math.max(0, Math.min(100, Number(e.target.value) || 0)) } : x)))} />
                </div>
              ) : (
                <button key={i} onClick={() => set(n.v)} className={cn("flex items-baseline justify-between rounded-md border px-3 py-3 text-left transition-colors hover:bg-raised", vol === n.v ? "border-accent/60 bg-accent/5" : "border-line")}>
                  <span className="truncate text-sm">{n.nome}</span><span className="font-mono text-lg tabular-nums">{n.v}</span>
                </button>
              ))}
            </div>
          </Section>
          <Section title="Saída"><div className="-mt-4"><SoundOutput /></div></Section>
        </div>

        <div className="space-y-4 lg:col-span-2 2xl:col-span-1">
          <Section title="Mudar aos poucos" desc="Quem faz é o computador de casa: pode fechar a página.">
            <div className="grid grid-cols-2 gap-3">
              <label><Label>Chegar em</Label><Input type="number" min={0} max={100} value={alvo} onChange={(e) => setAlvo(Math.max(0, Math.min(100, Number(e.target.value) || 0)))} /></label>
              <label><Label>Durante</Label><Select value={min} onChange={(e) => setMin(Number(e.target.value))}>{[2, 5, 10, 20, 30, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}</Select></label>
            </div>
            <Button className="mt-3 w-full" variant="primary" disabled={casa === "fora" || alvo === vol} action={async () => {
              try {
                await apiFetch("/api/macros", { json: { id: "som-aos-poucos", name: "Som aos poucos", steps: suave(vol, alvo, min) } });
                apiFetch("/api/macros/run", { json: { id: "som-aos-poucos" } }).catch(() => {});
                notify(`De ${vol} até ${alvo} em ${min} min`);
              } catch (e) { notify((e as Error).message, "error"); }
            }}>Ir de {vol} até {alvo}</Button>
          </Section>
          <Section title="Teto de volume" desc="Vale enquanto esta tela estiver aberta em algum aparelho.">
            <div className="flex flex-wrap gap-2">
              {[0, 15, 20, 30, 40].map((t) => (
                <button key={t} aria-pressed={teto === t} onClick={() => setTeto(t)} className={cn("h-9 rounded-md border px-3 text-sm", teto === t ? "border-accent/60 bg-accent/10 text-accent" : "border-line text-muted hover:text-fg")}>{t || "Sem teto"}</button>
              ))}
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}
