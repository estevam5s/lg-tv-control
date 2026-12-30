"use client";

import { useEffect, useState } from "react";
import { Keyboard } from "lucide-react";
import { TECLAS } from "@/components/teclado";
import { useTv } from "@/components/tv-provider";
import { PageHeader, Section } from "@/components/ui";
import { cn } from "@/lib/client";
import { usePref } from "@/lib/pref";

const PAINEL: [string, string][] = [["⌘ K", "Buscar tela, app ou comando"], ["⌘ B", "Fixar ou soltar o menu"], ["Esc", "Fechar o que estiver aberto"], ["1 a 9", "Abrir o favorito, na tela Favoritos"]];

export default function AtalhosPage() {
  const { button } = useTv();
  const [ligado, setLigado] = usePref("lgtv:teclado", false);
  const [ultima, setUltima] = useState<string>();
  useEffect(() => {
    let t: ReturnType<typeof setTimeout>;
    const viu = (e: Event) => { setUltima((e as CustomEvent<string>).detail); clearTimeout(t); t = setTimeout(() => setUltima(undefined), 500); };
    window.addEventListener("lgtv-tecla", viu);
    return () => { clearTimeout(t); window.removeEventListener("lgtv-tecla", viu); };
  }, []);

  return (
    <>
      <PageHeader title="Teclado do computador" desc="Use as teclas do Mac como controle remoto." />
      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Section title="Teclas da TV" desc="Clique numa tecla para testar.">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 2xl:grid-cols-4">
            {TECLAS.map((t) => (
              <button key={t.botao} onClick={() => button(t.botao)} className={cn("flex items-center gap-3 rounded-md border px-3 py-2.5 text-left transition-all hover:bg-raised", ultima === t.botao ? "scale-[1.02] border-accent bg-accent/15" : "border-line")}>
                <kbd className="grid h-8 min-w-8 place-items-center rounded border border-line bg-raised px-1.5 font-mono text-xs">{t.mostra}</kbd>
                <span className="min-w-0 truncate text-sm">{t.faz}</span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-dim">Os números de 0 a 9 vão para a TV como no controle.</p>
        </Section>
        <div className="space-y-4">
          <Section>
            <button role="switch" aria-checked={ligado} onClick={() => setLigado(!ligado)} className="flex w-full items-center gap-4 text-left">
              <Keyboard className={cn("h-8 w-8 shrink-0", ligado ? "text-accent" : "text-dim")} />
              <span className="flex-1">
                <span className="block font-semibold">{ligado ? "As teclas controlam a TV" : "Modo teclado desligado"}</span>
                <span className="mt-0.5 block text-sm text-muted">{ligado ? "Vale em qualquer tela do painel, menos dentro de um campo de texto." : "Ligue para usar as setas daqui na TV."}</span>
              </span>
              <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", ligado ? "bg-accent" : "bg-hover")}><span className={cn("absolute top-0.5 h-5 w-5 rounded-full transition-all", ligado ? "left-[22px] bg-accent-fg" : "left-0.5 bg-muted")} /></span>
            </button>
          </Section>
          <Section title="Teclas do painel">
            <dl className="space-y-2.5 text-sm">
              {PAINEL.map(([k, v]) => <div key={k} className="flex items-center gap-3"><dt className="w-16 shrink-0 font-mono text-xs text-accent">{k}</dt><dd className="text-muted">{v}</dd></div>)}
            </dl>
          </Section>
        </div>
      </div>
    </>
  );
}
