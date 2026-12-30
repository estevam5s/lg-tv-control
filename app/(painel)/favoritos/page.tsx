"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Cable, Globe2, Plus, Trash2, Tv } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useApps } from "@/components/use-apps";
import { Button, Empty, Input, Label, PageHeader, Section, Select } from "@/components/ui";
import { apiFetch, cn, iconUrl } from "@/lib/client";
import { usePref } from "@/lib/pref";
import { useFetch } from "@/lib/use-fetch";

type Tipo = "app" | "entrada" | "canal" | "site";
export type Favorito = { tipo: Tipo; ref: string; nome: string; icone?: string; cor?: string };
type Entrada = { id: string; label: string };
type Canal = { channelId: string; channelNumber: string; channelName: string };
const NOMES: Record<Tipo, string> = { app: "App", entrada: "Entrada", canal: "Canal", site: "Site" };

export default function FavoritosPage() {
  const { state, call, notify } = useTv();
  const apps = useApps();
  const [lista, setLista] = usePref<Favorito[]>("lgtv:favoritos", []);
  const [teclado] = usePref("lgtv:teclado", false);
  const [organizar, setOrganizar] = useState(false);
  const [tipo, setTipo] = useState<Tipo>("app");
  const [ref, setRef] = useState("");
  const [nome, setNome] = useState("");
  const on = state?.status === "connected";
  const entradas = useFetch<Entrada[]>(on && tipo === "entrada" ? "/api/tv/inputs" : null);
  const canais = useFetch<Canal[]>(on && tipo === "canal" ? "/api/tv/channels" : null);

  const opcoes = useMemo<Favorito[]>(() => {
    if (tipo === "app") return (apps ?? []).filter((a) => !a.systemApp).map((a) => ({ tipo, ref: a.id, nome: a.title, icone: a.icon, cor: a.bgColor }));
    if (tipo === "entrada") return (entradas.data ?? []).map((i) => ({ tipo, ref: i.id, nome: i.label }));
    if (tipo === "canal") return (canais.data ?? []).map((c) => ({ tipo, ref: c.channelId, nome: `${c.channelNumber} ${c.channelName}` }));
    return [];
  }, [tipo, apps, entradas.data, canais.data]);

  const abrir = useCallback((f: Favorito) => {
    if (f.tipo === "app") return call("ssap://system.launcher/launch", { id: f.ref }, `Abrindo ${f.nome}`);
    if (f.tipo === "entrada") return call("ssap://tv/switchInput", { inputId: f.ref }, `Mudando para ${f.nome}`);
    if (f.tipo === "canal") return call("ssap://tv/openChannel", { channelId: f.ref }, f.nome);
    return apiFetch("/api/tv/cast", { json: { kind: "url", url: f.ref } }).then(() => notify(`Abrindo ${f.nome}`), (e: Error) => notify(e.message, "error"));
  }, [call, notify]);

  useEffect(() => {
    if (teclado) return; // com o modo teclado, os números vão para a TV
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest?.("input, select, textarea")) return;
      const f = /^[1-9]$/.test(e.key) ? lista[Number(e.key) - 1] : undefined;
      if (f) abrir(f);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [lista, teclado, abrir]);

  const mover = (i: number, d: number) => {
    const n = [...lista];
    const [x] = n.splice(i, 1);
    n.splice(i + d, 0, x);
    setLista(n);
  };

  const juntar = () => {
    let novo = opcoes.find((o) => o.ref === ref);
    if (tipo === "site") {
      try {
        const u = new URL(/^https?:\/\//.test(ref) ? ref : `https://${ref}`);
        novo = { tipo, ref: u.toString(), nome: nome.trim() || u.hostname };
      } catch { return notify("Endereço inválido", "error"); }
    }
    if (!novo) return;
    if (lista.some((f) => f.ref === novo.ref)) return notify("Já está nos favoritos", "error");
    setLista([...lista, novo]);
    setRef(""); setNome("");
  };

  return (
    <>
      <PageHeader title="Favoritos" desc={teclado ? "Clique para abrir na TV." : "Clique para abrir na TV, ou aperte de 1 a 9."} actions={lista.length > 0 && <Button size="sm" onClick={() => setOrganizar(!organizar)}>{organizar ? "Pronto" : "Organizar"}</Button>} />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <div>
          {lista.length === 0 ? <Empty>Escolha ao lado o que você mais abre. A lista fica guardada neste aparelho.</Empty> : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 min-[1900px]:grid-cols-6">
              {lista.map((f, i) => (
                <div key={f.ref} className="group relative overflow-hidden rounded-lg border border-line bg-surface transition-all hover:-translate-y-0.5 hover:border-accent/50">
                  <button onClick={() => abrir(f)} className="block w-full text-left">
                    <span className="grid aspect-[16/10] place-items-center" style={{ background: f.cor || "var(--color-raised)" }}>
                      {f.icone ? <img src={iconUrl(f.icone)} alt="" className="h-full w-full object-contain" /> : f.tipo === "site" ? <Globe2 className="h-7 w-7 text-muted" /> : f.tipo === "canal" ? <Tv className="h-7 w-7 text-muted" /> : <Cable className="h-7 w-7 text-muted" />}
                    </span>
                    <span className="flex items-center gap-2 px-3 py-2.5">
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{f.nome}</span><span className="text-xs text-dim">{NOMES[f.tipo]}</span></span>
                      {i < 9 && !teclado && <kbd className="rounded border border-line px-1.5 font-mono text-xs text-dim group-hover:border-accent/50 group-hover:text-accent">{i + 1}</kbd>}
                    </span>
                  </button>
                  {organizar && (
                    <div className="tv-entra flex border-t border-line">
                      <Button variant="ghost" size="sm" className="flex-1" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Mover para antes"><ArrowLeft className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className="flex-1" disabled={i === lista.length - 1} onClick={() => mover(i, 1)} aria-label="Mover para depois"><ArrowRight className="h-4 w-4" /></Button>
                      <Button variant="ghost" size="sm" className="flex-1" onClick={() => setLista(lista.filter((_, j) => j !== i))} aria-label={`Tirar ${f.nome}`}><Trash2 className="h-4 w-4" /></Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
        <Section title="Adicionar" className="self-start">
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); juntar(); }}>
            <div className="grid grid-cols-4 gap-1 rounded-md border border-line p-1">
              {(Object.keys(NOMES) as Tipo[]).map((t) => <button type="button" key={t} aria-pressed={tipo === t} onClick={() => { setTipo(t); setRef(""); }} className={cn("rounded py-1.5 text-xs", tipo === t ? "bg-raised text-fg" : "text-muted hover:text-fg")}>{NOMES[t]}</button>)}
            </div>
            {tipo === "site" ? (
              <>
                <label className="block"><Label>Endereço</Label><Input value={ref} onChange={(e) => setRef(e.target.value)} placeholder="exemplo.com.br" inputMode="url" /></label>
                <label className="block"><Label hint="opcional">Nome</Label><Input value={nome} onChange={(e) => setNome(e.target.value)} maxLength={40} /></label>
              </>
            ) : (
              <label className="block"><Label>{NOMES[tipo]}</Label>
                <Select value={ref} onChange={(e) => setRef(e.target.value)}>
                  <option value="">{opcoes.length ? "Escolha" : on ? "Carregando a lista da TV" : "Ligue a TV para ver a lista"}</option>
                  {opcoes.map((o) => <option key={o.ref} value={o.ref}>{o.nome}</option>)}
                </Select>
              </label>
            )}
            <Button type="submit" variant="primary" className="w-full" disabled={!ref.trim()}><Plus className="h-4 w-4" /> Adicionar</Button>
          </form>
        </Section>
      </div>
    </>
  );
}
