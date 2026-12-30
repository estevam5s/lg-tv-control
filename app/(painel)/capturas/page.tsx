"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Camera, ChevronLeft, ChevronRight, Download, Timer, Trash2, X } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useAppNames } from "@/components/use-apps";
import { Button, Empty, PageHeader, Select } from "@/components/ui";
import { cn } from "@/lib/client";
import { apagarFoto, apagarTodas, guardarFoto, lerFotos, LIMITE, type Foto } from "@/lib/fotos";

export default function CapturasPage() {
  const { state, notify } = useTv();
  const nomes = useAppNames();
  const [fotos, setFotos] = useState<Foto[]>();
  const [ver, setVer] = useState<number | null>(null);
  const [cada, setCada] = useState(30);
  const [seguindo, setSeguindo] = useState(false);
  const [certeza, setCerteza] = useState(false);
  const app = state?.foregroundApp?.appId;
  const on = state?.status === "connected";

  const ler = useCallback(() => lerFotos().then(setFotos, (e: Error) => { setFotos([]); notify(e.message, "error"); }), [notify]);
  useEffect(() => { ler(); }, [ler]);
  const urls = useMemo(() => new Map((fotos ?? []).map((f) => [f.id, URL.createObjectURL(f.blob)])), [fotos]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);

  const tirar = useCallback(async () => {
    try {
      const r = await fetch("/api/tv/screenshot", { cache: "no-store" });
      if (!r.ok) throw new Error(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Falha na captura");
      await guardarFoto({ id: Date.now(), app, blob: await r.blob() });
      await ler();
      return true;
    } catch (e) { notify((e as Error).message, "error"); return false; }
  }, [app, ler, notify]);

  const agora = useRef(tirar);
  useEffect(() => { agora.current = tirar; }, [tirar]);
  useEffect(() => {
    if (!seguindo) return;
    let vivo = true;
    let t: ReturnType<typeof setTimeout>;
    const roda = async () => {
      const ok = await agora.current();
      if (!vivo) return;
      if (ok) t = setTimeout(roda, cada * 1000);
      else setSeguindo(false);
    };
    roda();
    return () => { vivo = false; clearTimeout(t); };
  }, [seguindo, cada]);

  useEffect(() => {
    if (ver === null) return;
    const n = fotos?.length ?? 0;
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVer(null);
      if (e.key === "ArrowLeft") setVer((v) => Math.max(0, (v ?? 0) - 1));
      if (e.key === "ArrowRight") setVer((v) => Math.min(n - 1, (v ?? 0) + 1));
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ver, fotos]);

  const quando = (f: Foto) => new Date(f.id).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const aberta = ver !== null ? fotos?.[ver] : undefined;

  return (
    <>
      <PageHeader title="Capturas" desc={`As últimas ${LIMITE} fotos da tela ficam só neste aparelho.`} actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Intervalo" className="w-auto" value={cada} onChange={(e) => setCada(Number(e.target.value))} disabled={seguindo}>
            {[10, 30, 60, 300].map((s) => <option key={s} value={s}>a cada {s < 60 ? `${s} s` : `${s / 60} min`}</option>)}
          </Select>
          <Button disabled={!on} onClick={() => setSeguindo(!seguindo)} className={cn(seguindo && "border-accent/50 text-accent")}><Timer className="h-4 w-4" /> {seguindo ? "Parar sequência" : "Sequência"}</Button>
          <Button variant="primary" disabled={!on || seguindo} action={tirar}><Camera className="h-4 w-4" /> Capturar</Button>
        </div>
      } />
      {fotos?.length === 0 && <Empty>{on ? "Nenhuma captura ainda. Conteúdo protegido, como o da Netflix, sai preto." : "Ligue a TV para tirar a primeira foto da tela."}</Empty>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-5">
        {fotos?.map((f, i) => (
          <button key={f.id} onClick={() => setVer(i)} className="group overflow-hidden rounded-lg border border-line bg-surface text-left transition-colors hover:border-accent/50">
            <span className="block aspect-video overflow-hidden bg-bg"><img src={urls.get(f.id)} alt="" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" /></span>
            <span className="flex justify-between gap-2 px-3 py-2 text-xs"><span className="truncate">{f.app ? nomes[f.app] ?? f.app : "Tela da TV"}</span><span className="shrink-0 font-mono text-dim">{quando(f)}</span></span>
          </button>
        ))}
      </div>
      {!!fotos?.length && (
        <div className="mt-5 flex justify-end">
          <Button size="sm" variant={certeza ? "danger" : "ghost"} onBlur={() => setCerteza(false)} action={async () => { if (!certeza) return setCerteza(true); await apagarTodas(); setCerteza(false); await ler(); }}>
            <Trash2 className="h-4 w-4" /> {certeza ? `Apagar as ${fotos.length} mesmo` : "Apagar todas"}
          </Button>
        </div>
      )}
      {aberta && ver !== null && (
        <div role="dialog" aria-modal aria-label="Captura" className="fixed inset-0 z-[70] flex flex-col bg-black/90 p-4" onClick={() => setVer(null)}>
          <div className="flex items-center gap-2 text-sm" onClick={(e) => e.stopPropagation()}>
            <span className="flex-1 truncate">{aberta.app ? nomes[aberta.app] ?? aberta.app : "Tela da TV"}, {quando(aberta)}</span>
            <a href={urls.get(aberta.id)} download={`tv-${new Date(aberta.id).toISOString().slice(0, 19).replace(/[:T]/g, "-")}.jpg`} className="grid h-10 w-10 place-items-center rounded-md hover:bg-raised" aria-label="Baixar"><Download className="h-4 w-4" /></a>
            <Button size="icon" variant="ghost" aria-label="Apagar" action={async () => { await apagarFoto(aberta.id); setVer(null); await ler(); }}><Trash2 className="h-4 w-4" /></Button>
            <Button size="icon" variant="ghost" aria-label="Fechar" onClick={() => setVer(null)}><X className="h-4 w-4" /></Button>
          </div>
          <div className="flex min-h-0 flex-1 items-center gap-2" onClick={(e) => e.stopPropagation()}>
            <Button size="icon" variant="ghost" disabled={ver === 0} onClick={() => setVer(ver - 1)} aria-label="Anterior"><ChevronLeft /></Button>
            <img src={urls.get(aberta.id)} alt="" className="mx-auto max-h-full min-w-0 max-w-full flex-1 object-contain" />
            <Button size="icon" variant="ghost" disabled={ver >= (fotos?.length ?? 0) - 1} onClick={() => setVer(ver + 1)} aria-label="Próxima"><ChevronRight /></Button>
          </div>
        </div>
      )}
    </>
  );
}
