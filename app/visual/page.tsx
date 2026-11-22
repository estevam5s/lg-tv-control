"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, Check, Tv, X } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useApps } from "@/components/use-apps";
import { Button, Input, Label, PageHeader, Section, Spinner } from "@/components/ui";
import { apiFetch, cn, iconUrl } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Theme = { id: string; name: string; bg: string; panel: string; fg: string; accent: string };
type Settings = {
  theme: string; title: string; note: string; wallpaper: string | null; favorites: string[];
  showInputs: boolean; showMacros: boolean; ambientMinutes: number; autoOpen: boolean; version: number;
};
type Media = { id: string; name: string; mime: string };

export default function VisualPage() {
  const home = useFetch<{ settings: Settings; themes: Theme[] }>("/api/tvhome");
  if (!home.data) return <><PageHeader title="Visual da TV" /><Spinner /></>;
  return <Editor initial={home.data.settings} themes={home.data.themes} />;
}

function Editor({ initial, themes }: { initial: Settings; themes: Theme[] }) {
  const { notify } = useTv();
  const apps = useApps();
  const media = useFetch<Media[]>("/api/media");
  const [s, setS] = useState(initial);
  const [saved, setSaved] = useState(initial.version);
  const [previewKey, setPreviewKey] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // salva sozinho meio segundo depois de cada mudança; a TV recarrega em até 15 s
  const update = (patch: Partial<Settings>) => {
    const next = { ...s, ...patch };
    setS(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      try {
        const r = await apiFetch<Settings>("/api/tvhome", { method: "PUT", json: next });
        setSaved(r.version);
        setPreviewKey((k) => k + 1);
      } catch (e) {
        notify((e as Error).message, "error");
      }
    }, 500);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const favs = s.favorites;
  const images = (media.data ?? []).filter((m) => m.mime.startsWith("image/"));
  const move = (i: number, d: -1 | 1) => {
    const f = [...favs];
    [f[i], f[i + d]] = [f[i + d], f[i]];
    update({ favorites: f });
  };

  return (
    <>
      <PageHeader
        title="Visual da TV"
        desc="Uma tela inicial própria para a TV: relógio, seus apps, entradas e automações, com o tema que você escolher."
        actions={
          <Button variant="primary" action={async () => {
            try { await apiFetch("/api/tvhome/open", { method: "POST" }); notify("Abrindo na TV"); } catch (e) { notify((e as Error).message, "error"); }
          }}>
            <Tv className="h-4 w-4" /> Abrir na TV
          </Button>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[1fr_400px]">
        <div className="space-y-4">
          <Preview version={saved} reloadKey={previewKey} />
          <p className="text-xs leading-relaxed text-dim">
            Ela abre no navegador da TV e se navega com as setas e o OK do controle. O botão Home do controle volta para a tela da LG.
            Trocar a tela inicial da LG de verdade exigiria o modo desenvolvedor da LG ou desbloquear a TV.
          </p>
        </div>

        <div className="space-y-4">
          <Section title="Tema">
            <div className="grid grid-cols-5 gap-2">
              {themes.map((t) => (
                <button key={t.id} onClick={() => update({ theme: t.id })} title={t.name} className={cn("overflow-hidden rounded-md border-2", s.theme === t.id ? "border-accent" : "border-line")}>
                  <span className="block h-12" style={{ background: t.bg }}>
                    <span className="mx-auto mt-3 block h-2 w-8 rounded-full" style={{ background: t.accent }} />
                    <span className="mx-auto mt-1.5 block h-1.5 w-5 rounded-full" style={{ background: t.panel }} />
                  </span>
                  <span className="block bg-surface py-1 text-[10px] text-muted">{t.name}</span>
                </button>
              ))}
            </div>
          </Section>

          <Section title="Textos">
            <div className="space-y-3">
              <label className="block"><Label>Título</Label><Input value={s.title} maxLength={40} onChange={(e) => update({ title: e.target.value })} placeholder="Ex.: Sala" /></label>
              <label className="block"><Label hint="aparece embaixo do título">Recado</Label><Input value={s.note} maxLength={160} onChange={(e) => update({ note: e.target.value })} placeholder="Ex.: Boa sessão de cinema" /></label>
            </div>
          </Section>

          <Section title="Papel de parede" desc="Use uma foto da biblioteca de Transmitir.">
            <div className="grid grid-cols-4 gap-2">
              <button onClick={() => update({ wallpaper: null })} className={cn("grid aspect-video place-items-center rounded border-2 text-[11px] text-muted", !s.wallpaper ? "border-accent" : "border-line")}>Nenhum</button>
              {images.map((m) => (
                <button key={m.id} onClick={() => update({ wallpaper: m.id })} title={m.name} className={cn("aspect-video overflow-hidden rounded border-2", s.wallpaper === m.id ? "border-accent" : "border-line")}>
                  <img src={`/api/media/${m.id}`} alt={m.name} className="h-full w-full object-cover" loading="lazy" />
                </button>
              ))}
            </div>
            {images.length === 0 && <p className="mt-2 text-xs text-dim">Nenhuma foto ainda. <Link href="/midia" className="text-accent">Adicione em Transmitir</Link>.</p>}
          </Section>

          <Section title="Apps na tela" desc={favs.length ? "Na ordem abaixo." : "Automático: os apps instalados, até 12."}>
            {favs.length > 0 && (
              <ol className="mb-3 space-y-1">
                {favs.map((id, i) => {
                  const a = apps?.find((x) => x.id === id);
                  return (
                    <li key={id} className="flex items-center gap-2 rounded border border-line px-2 py-1 text-sm">
                      <span className="flex-1 truncate">{a?.title ?? id}</span>
                      <button disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-muted disabled:opacity-30" aria-label="Subir"><ArrowUp className="h-3.5 w-3.5" /></button>
                      <button disabled={i === favs.length - 1} onClick={() => move(i, 1)} className="p-1 text-muted disabled:opacity-30" aria-label="Descer"><ArrowDown className="h-3.5 w-3.5" /></button>
                      <button onClick={() => update({ favorites: favs.filter((x) => x !== id) })} className="p-1 text-muted hover:text-bad" aria-label="Remover"><X className="h-3.5 w-3.5" /></button>
                    </li>
                  );
                })}
              </ol>
            )}
            <div className="grid max-h-56 grid-cols-4 gap-1.5 overflow-y-auto">
              {(apps ?? []).filter((a) => !a.systemApp).map((a) => {
                const on = favs.includes(a.id);
                return (
                  <button key={a.id} onClick={() => update({ favorites: on ? favs.filter((x) => x !== a.id) : [...favs, a.id] })} title={a.title}
                    className={cn("relative overflow-hidden rounded border", on ? "border-accent" : "border-line opacity-70 hover:opacity-100")}>
                    <span className="block aspect-[16/10]" style={{ background: a.bgColor || "var(--color-raised)" }}>
                      {a.icon && <img src={iconUrl(a.icon)} alt="" className="h-full w-full object-contain" loading="lazy" />}
                    </span>
                    {on && <Check className="absolute right-0.5 top-0.5 h-3.5 w-3.5 rounded-full bg-accent p-0.5 text-accent-fg" />}
                  </button>
                );
              })}
            </div>
          </Section>

          <Section title="Comportamento">
            <div className="space-y-3 text-sm">
              <Toggle label="Mostrar entradas (HDMI, TV ao vivo)" checked={s.showInputs} onChange={(v) => update({ showInputs: v })} />
              <Toggle label="Mostrar automações" checked={s.showMacros} onChange={(v) => update({ showMacros: v })} />
              <Toggle label="Abrir sozinha quando a TV ligar" hint="só com este servidor rodando" checked={s.autoOpen} onChange={(v) => update({ autoOpen: v })} />
              <label className="block">
                <Label hint="relógio grande depois de um tempo parado; 0 desliga">Modo relógio após (min)</Label>
                <Input type="number" min={0} max={60} value={s.ambientMinutes} onChange={(e) => update({ ambientMinutes: Number(e.target.value) })} className="w-28" />
              </label>
            </div>
          </Section>
        </div>
      </div>
    </>
  );
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5" />
      <span>{label}{hint && <span className="block text-xs text-dim">{hint}</span>}</span>
    </label>
  );
}

/** Prévia em escala da página que a TV abre (1920x1080). */
function Preview({ version, reloadKey }: { version: number; reloadKey: number }) {
  const wrap = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.4);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / 1920));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={wrap} className="relative aspect-video w-full overflow-hidden rounded-lg border border-line bg-black">
      <iframe
        key={`${version}-${reloadKey}`}
        src="/tv?preview=1"
        title="Prévia da tela da TV"
        style={{ width: 1920, height: 1080, transform: `scale(${scale})`, transformOrigin: "0 0" }}
        className="pointer-events-auto absolute left-0 top-0 border-0"
      />
      <span className="absolute right-2 top-2 rounded bg-black/70 px-2 py-0.5 text-[10px] text-white/80">Prévia</span>
    </div>
  );
}
