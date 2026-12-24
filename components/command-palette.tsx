"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AppWindow, ArrowLeft, Cable, CornerDownLeft, Home, Moon, Palette, Play, Power, Search, Sparkles, Volume2, VolumeX, Workflow, type LucideIcon,
} from "lucide-react";
import { useTv } from "./tv-provider";
import { useApps } from "./use-apps";
import { NAV } from "./nav";
import { apiFetch, cn } from "@/lib/client";

type Cmd = { id: string; group: string; label: string; hint?: string; icon: LucideIcon; keywords?: string; run: () => unknown };

export function openPalette() {
  window.dispatchEvent(new Event("lgtv-palette"));
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Busca global (⌘K / Ctrl+K): navega pelas rotas e executa ações na TV. */
export function CommandPalette() {
  const router = useRouter();
  const { state, call, button, power, notify } = useTv();
  const apps = useApps();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const [inputs, setInputs] = useState<Array<{ id: string; label: string }>>([]);
  const [macros, setMacros] = useState<Array<{ id: string; name: string }>>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const show = () => {
      setQ("");
      setSel(0);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => {
          if (!o) { setQ(""); setSel(0); }
          return !o;
        });
      }
    };
    const onOpen = show;
    window.addEventListener("keydown", onKey);
    window.addEventListener("lgtv-palette", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("lgtv-palette", onOpen);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 10);
    apiFetch<Array<{ id: string; label: string }>>("/api/tv/inputs").then(setInputs).catch(() => {});
    apiFetch<Array<{ id: string; name: string }>>("/api/macros").then(setMacros).catch(() => {});
  }, [open]);

  const commands = useMemo<Cmd[]>(() => {
    const go = (href: string) => () => {
      router.push(href);
      if (href.includes("#")) setTimeout(() => window.dispatchEvent(new HashChangeEvent("hashchange")), 50);
    };
    const list: Cmd[] = [];
    for (const g of NAV) {
      for (const n of g.items) {
        list.push({ id: `nav:${n.href}`, group: "Ir para", label: n.label, hint: n.desc, icon: n.icon, keywords: `${g.label} ${n.keywords ?? ""}`, run: go(n.href) });
        for (const s of n.subs ?? []) {
          list.push({ id: `nav:${s.href}`, group: "Ir para", label: `${n.label} › ${s.label}`, icon: n.icon, keywords: s.keywords, run: go(s.href) });
        }
      }
    }
    const on = state?.status === "connected";
    list.push(
      { id: "act:power", group: "Ações", label: on ? "Desligar a TV" : "Ligar a TV", icon: Power, keywords: "energia", run: () => power(on ? "off" : "on") },
      { id: "act:mute", group: "Ações", label: state?.muted ? "Tirar o mudo" : "Mutar", icon: VolumeX, keywords: "som silencio", run: () => call("ssap://audio/setMute", { mute: !state?.muted }) },
      { id: "act:home", group: "Ações", label: "Botão Início", icon: Home, keywords: "home", run: () => button("HOME") },
      { id: "act:back", group: "Ações", label: "Botão Voltar", icon: ArrowLeft, keywords: "back", run: () => button("BACK") },
      { id: "act:play", group: "Ações", label: "Play / pausar", icon: Play, keywords: "pause", run: () => button("PLAY") },
      { id: "act:screenoff", group: "Ações", label: "Apagar só a tela", icon: Moon, keywords: "tela desligar imagem", run: () => power("screenOff") },
      {
        id: "act:visual", group: "Ações", label: "Abrir o visual personalizado na TV", icon: Palette, keywords: "tela inicial tema",
        run: () => apiFetch("/api/tvhome/open", { method: "POST" }).then(() => notify("Abrindo na TV"), (e) => notify(e.message, "error")),
      },
      {
        id: "act:identify", group: "Ações", label: "O que está passando?", icon: Sparkles, keywords: "identificar filme serie",
        run: () => apiFetch("/api/tv/identify", { method: "POST" }).then(() => notify("Identificado: veja em Ao vivo"), (e) => notify(e.message, "error")),
      },
    );
    for (const v of [10, 20, 30, 50]) {
      list.push({ id: `vol:${v}`, group: "Ações", label: `Volume ${v}`, icon: Volume2, keywords: "som", run: () => call("ssap://audio/setVolume", { volume: v }) });
    }
    // "volume 37" digitado na busca
    const m = /^vol(?:ume)?\s+(\d{1,3})$/.exec(norm(q.trim()));
    if (m) {
      const v = Math.min(100, Number(m[1]));
      list.unshift({ id: "vol:custom", group: "Ações", label: `Volume ${v}`, icon: Volume2, run: () => call("ssap://audio/setVolume", { volume: v }) });
    }
    for (const a of (apps ?? []).filter((x) => !x.systemApp)) {
      list.push({ id: `app:${a.id}`, group: "Abrir app", label: a.title, icon: AppWindow, keywords: a.id, run: () => call("ssap://system.launcher/launch", { id: a.id }, `Abrindo ${a.title}`) });
    }
    for (const i of inputs) {
      list.push({ id: `in:${i.id}`, group: "Entrada", label: i.label, icon: Cable, keywords: `entrada ${i.id}`, run: () => call("ssap://tv/switchInput", { inputId: i.id }, `Mudando para ${i.label}`) });
    }
    for (const mc of macros) {
      list.push({
        id: `mac:${mc.id}`, group: "Automação", label: mc.name, icon: Workflow, keywords: "rodar macro",
        run: () => apiFetch("/api/macros/run", { json: { id: mc.id } }).then(() => notify(`"${mc.name}" concluída`), (e) => notify(e.message, "error")),
      });
    }
    return list;
  }, [router, state?.status, state?.muted, apps, inputs, macros, q, call, button, power, notify]);

  const results = useMemo(() => {
    const t = norm(q.trim());
    if (!t) return commands.filter((c) => c.group !== "Abrir app" && c.group !== "Entrada").slice(0, 40);
    const words = t.split(/\s+/);
    return commands
      .map((c) => {
        const hay = norm(`${c.label} ${c.keywords ?? ""} ${c.group} ${c.hint ?? ""}`);
        if (!words.every((w) => hay.includes(w))) return null;
        const score = norm(c.label).startsWith(t) ? 0 : norm(c.label).includes(t) ? 1 : 2;
        return { c, score };
      })
      .filter((x): x is { c: Cmd; score: number } => x !== null)
      .sort((a, b) => a.score - b.score)
      .slice(0, 40)
      .map((x) => x.c);
  }, [commands, q]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${sel}"]`)?.scrollIntoView({ block: "nearest" });
  }, [sel]);

  if (!open) return null;

  const run = (c?: Cmd) => {
    if (!c) return;
    setOpen(false);
    c.run();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center bg-black/60 px-4 pt-[12vh]" onClick={() => setOpen(false)}>
      <div className="w-full max-w-xl overflow-hidden rounded-xl border border-line bg-surface shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 border-b border-line px-4">
          <Search className="h-4 w-4 text-dim" />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => { setQ(e.target.value); setSel(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
              else if (e.key === "Enter") { e.preventDefault(); run(results[sel]); }
              else if (e.key === "Escape") setOpen(false);
            }}
            placeholder="Página, app, entrada, ação ou &quot;volume 25&quot;"
            className="h-12 flex-1 bg-transparent text-sm text-fg outline-none placeholder:text-dim"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] text-dim">esc</kbd>
        </div>
        <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-1.5">
          {results.length === 0 && <p className="px-3 py-6 text-center text-sm text-muted">Nada encontrado.</p>}
          {results.map((c, i) => {
            const header = i === 0 || results[i - 1].group !== c.group ? c.group : null;
            return (
              <div key={c.id}>
                {header && <div className="px-3 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-dim">{header}</div>}
                <button
                  data-idx={i}
                  onMouseMove={() => setSel(i)}
                  onClick={() => run(c)}
                  className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-sm", i === sel ? "bg-raised text-fg" : "text-muted")}
                >
                  <c.icon className={cn("h-4 w-4 shrink-0", i === sel && "text-accent")} />
                  <span className="flex-1 truncate">{c.label}</span>
                  {c.hint && <span className="hidden max-w-[45%] truncate text-xs text-dim sm:block">{c.hint}</span>}
                  {i === sel && <CornerDownLeft className="h-3.5 w-3.5 shrink-0 text-dim" />}
                </button>
              </div>
            );
          })}
        </div>
        <div className="flex gap-4 border-t border-line px-4 py-2 text-[11px] text-dim">
          <span>↑↓ navegar</span><span>↵ executar</span><span>⌘K abrir/fechar</span>
        </div>
      </div>
    </div>
  );
}
