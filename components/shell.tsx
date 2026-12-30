"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ChevronDown, Globe2, Keyboard, MoreHorizontal, Pin, PinOff, Power, QrCode, RefreshCw, Search, X } from "lucide-react";
import { useTv } from "./tv-provider";
import { useAppNames } from "./use-apps";
import { CommandPalette, openPalette } from "./command-palette";
import { NAV, type NavItem } from "./nav";
import { Simbolo } from "./site/marca";
import { TecladoGlobal } from "./teclado";
import { apiFetch, cn } from "@/lib/client";
import { usePref } from "@/lib/pref";

const MOBILE_MAIN = ["/painel", "/controle", "/ao-vivo", "/apps"];

const STATUS = {
  connected: { label: "Conectada", dot: "bg-ok" },
  connecting: { label: "Conectando", dot: "bg-warn animate-pulse" },
  pairing: { label: "Aceite na TV", dot: "bg-warn animate-pulse" },
  disconnected: { label: "Desligada ou fora da rede", dot: "bg-dim" },
} as const;

/** Avisa a página quando um subitem (#âncora) é clicado: o Next não dispara hashchange. */
function announceHash() {
  setTimeout(() => window.dispatchEvent(new HashChangeEvent("hashchange")), 30);
}

/** Menu estilo Supabase: abre ao passar o mouse, fecha ao sair, e fica aberto quando fixado. */
function useLateral() {
  const [fixa, setFixa] = usePref("lgtv:fixa", false);
  const [perto, setPerto] = useState(false);
  const relogio = useRef<ReturnType<typeof setTimeout>>(undefined);
  const mudar = (v: boolean, ms: number) => {
    clearTimeout(relogio.current);
    relogio.current = setTimeout(() => setPerto(v), ms);
  };
  useEffect(() => () => clearTimeout(relogio.current), []);
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "b") { e.preventDefault(); setFixa(!fixa); }
      if (e.key === "Escape") setPerto(false);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  });
  return {
    fixa, setFixa, aberta: fixa || perto,
    eventos: {
      onPointerEnter: (e: React.PointerEvent) => e.pointerType === "mouse" && mudar(true, 70),
      onPointerLeave: (e: React.PointerEvent) => e.pointerType === "mouse" && mudar(false, 160),
      onFocus: (e: React.FocusEvent) => (e.target as HTMLElement).matches(":focus-visible") && mudar(true, 0),
      onBlur: (e: React.FocusEvent) => { if (!e.currentTarget.contains(e.relatedTarget)) mudar(false, 0); },
    },
  };
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const { fixa, setFixa, aberta, eventos } = useLateral();
  if (path.startsWith("/login")) return <>{children}</>;

  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  // no celular o /controle é um app de tela cheia com a própria barra
  const fullRemote = path === "/controle";
  const rail = !aberta;

  return (
    <div className="flex min-h-dvh">
      {/* o menu ocupa lugar na página: quando ele abre, o conteúdo encolhe junto e nunca fica por baixo */}
      <aside {...eventos} aria-label="Menu" className={cn("lateral sticky top-0 z-40 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-line bg-surface md:flex", rail && "lateral-fina")}>
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-[18px]">
          <div className="grid h-8 w-8 shrink-0 place-items-center rounded bg-accent text-accent-fg">
            <Simbolo className="h-5 w-5" />
          </div>
          <div className="lat-rot min-w-0 flex-1 leading-tight">
            <div className="truncate text-sm font-semibold">Sala de Controle</div>
            <div className="truncate text-[11px] text-muted">TV LG webOS</div>
          </div>
          <button
            type="button"
            onClick={() => setFixa(!fixa)}
            aria-pressed={fixa}
            tabIndex={rail ? -1 : 0}
            title={fixa ? "Soltar o menu (⌘B)" : "Fixar o menu aberto (⌘B)"}
            aria-label={fixa ? "Soltar o menu" : "Fixar o menu aberto"}
            className={cn("lat-rot -mr-1.5 grid h-8 w-8 shrink-0 place-items-center rounded-md border hover:bg-raised", fixa ? "border-accent/50 text-accent" : "border-line text-muted hover:text-fg")}
          >
            {fixa ? <PinOff className="h-4 w-4" /> : <Pin className="h-4 w-4" />}
          </button>
        </div>

        <div className="shrink-0 px-3.5 pt-3">
          <button onClick={openPalette} title="Buscar (⌘K)" aria-label="Buscar ou executar" className="flex h-10 w-full items-center gap-2.5 overflow-hidden rounded-md border border-line bg-bg px-[11px] text-sm text-dim hover:text-fg">
            <Search className="h-4 w-4 shrink-0" />
            <span className="lat-rot flex-1 truncate text-left">Buscar ou executar</span>
            <kbd className="lat-rot rounded border border-line px-1 font-mono text-[10px]">⌘K</kbd>
          </button>
        </div>

        <nav className="lat-rolagem min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3.5 py-3">
          {NAV.map((g) => (
            <NavGroupBlock key={g.id} id={g.id} label={g.label} items={g.items} rail={rail} active={active} path={path} />
          ))}
        </nav>

        <SidebarFooter rail={rail} />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className={cn(fullRemote && "hidden md:block")}><StatusBar /></div>
        <main className={cn("w-full flex-1 md:px-6 md:pb-10 md:pt-6 2xl:px-8", fullRemote ? "" : "px-4 pb-28 pt-5")}>
          <CasaFora path={path} />
          <div key={path} className={fullRemote ? undefined : "tv-tela"}>{children}</div>
        </main>
      </div>

      {/* navegação mobile */}
      <nav className={cn("fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden", fullRemote && "hidden")}>
        {NAV.flatMap((g) => g.items).filter((n) => MOBILE_MAIN.includes(n.href)).map((n) => (
          <Link key={n.href} href={n.href} className={cn("flex flex-col items-center gap-1 py-2.5 text-[11px]", active(n.href) ? "text-accent" : "text-muted")}>
            <n.icon className="h-5 w-5" />
            {n.short ?? n.label}
          </Link>
        ))}
        <button onClick={() => setMore(true)} className="flex flex-col items-center gap-1 py-2.5 text-[11px] text-muted">
          <MoreHorizontal className="h-5 w-5" />
          Mais
        </button>
      </nav>
      {more && (
        <div className="fixed inset-0 z-50 bg-black/60 md:hidden" onClick={() => setMore(false)}>
          <div className="absolute inset-x-0 bottom-0 max-h-[80dvh] overflow-y-auto rounded-t-xl border-t border-line bg-surface p-3 pb-[calc(env(safe-area-inset-bottom)+12px)]" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1 flex items-center justify-between px-1">
              <button onClick={() => { setMore(false); openPalette(); }} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm text-muted">
                <Search className="h-4 w-4" /> Buscar
              </button>
              <button onClick={() => setMore(false)} aria-label="Fechar" className="p-2 text-muted"><X className="h-4 w-4" /></button>
            </div>
            <Link href="/" className="mt-2 flex items-center gap-3 rounded-md border border-line px-3 py-2.5 text-sm hover:bg-raised">
              <ArrowLeft className="h-4 w-4 text-accent" /> Voltar ao site
            </Link>
            {NAV.map((g) => (
              <div key={g.id} className="mt-2">
                <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-dim">{g.label}</div>
                {g.items.map((n) => (
                  <Link key={n.href} href={n.href} onClick={() => setMore(false)} className={cn("flex items-center gap-3 rounded-md px-3 py-2.5 text-sm hover:bg-raised", active(n.href) && "text-accent")}>
                    <n.icon className="h-4 w-4 text-muted" />
                    <span className="flex-1">{n.label}</span>
                    <span className="max-w-[45%] truncate text-[11px] text-dim">{n.desc}</span>
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
      <CommandPalette />
      <TecladoGlobal />
    </div>
  );
}

/** Faixa que explica por que nada responde quando o computador de casa está desligado. */
function CasaFora({ path }: { path: string }) {
  const { casa, motivo, tentar } = useTv();
  const [busy, setBusy] = useState(false);
  if (casa !== "fora" || path === "/diagnostico" || path === "/controle") return null;
  return (
    <div role="status" className="tv-entra mb-5 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-warn/30 bg-warn/5 px-4 py-3.5">
      <span className="tv-pulso h-2 w-2 shrink-0 rounded-full bg-warn" />
      <div className="min-w-0 flex-1 basis-60">
        <p className="text-sm font-medium">O computador de casa não respondeu</p>
        <p className="mt-0.5 text-xs text-muted">{motivo ?? "Sem ele o painel abre, mas nenhum comando chega na TV."}</p>
      </div>
      <div className="flex gap-2">
        <button disabled={busy} onClick={async () => { setBusy(true); await tentar(); setBusy(false); }} className="flex h-9 items-center gap-2 rounded-md border border-line bg-raised px-3 text-sm hover:bg-hover disabled:opacity-50">
          <RefreshCw className={cn("h-4 w-4", busy && "animate-spin")} /> Tentar de novo
        </button>
        <Link href="/diagnostico" className="flex h-9 items-center rounded-md px-3 text-sm text-muted hover:bg-raised hover:text-fg">Ver onde parou</Link>
      </div>
    </div>
  );
}

function NavGroupBlock({ id, label, items, rail, active, path }: { id: string; label: string; items: NavItem[]; rail: boolean; active: (h: string) => boolean; path: string }) {
  const [closed, setClosed] = usePref<boolean>(`lgtv:group:${id}`, false);
  return (
    <div className="mb-3">
      <div className="relative h-6">
        <span className={cn("absolute left-2 top-2.5 h-px w-6 bg-line transition-opacity", !rail && "opacity-0")} />
        <button onClick={() => setClosed(!closed)} tabIndex={rail ? -1 : 0} className="lat-rot flex w-full items-center justify-between px-2.5 text-xs text-dim hover:text-muted">
          {label}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", closed && "-rotate-90")} />
        </button>
      </div>
      {(!closed || rail) && (
        <div className="space-y-0.5">
          {items.map((n) => <NavEntry key={n.href} item={n} rail={rail} isActive={active(n.href)} path={path} />)}
        </div>
      )}
    </div>
  );
}

function NavEntry({ item: n, rail, isActive, path }: { item: NavItem; rail: boolean; isActive: boolean; path: string }) {
  const [open, setOpen] = useState(false);
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => setHash(location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [path]);
  const showSubs = !rail && !!n.subs && (open || isActive);

  return (
    <div>
      <div className={cn("group relative flex items-center rounded-md transition-colors", isActive ? "bg-raised text-fg" : "text-muted hover:bg-raised/60 hover:text-fg")}>
        {isActive && <span className="absolute -left-3.5 h-5 w-0.5 rounded-r bg-accent" />}
        <Link href={n.href} title={rail ? n.label : n.desc} aria-current={isActive ? "page" : undefined} className="flex h-9 min-w-0 flex-1 items-center gap-3 px-3 text-sm">
          <n.icon className={cn("h-4 w-4 shrink-0 transition-transform group-hover:scale-110", isActive && "text-accent")} />
          <span className="lat-rot truncate">{n.label}</span>
        </Link>
        {n.subs && (
          <button onClick={() => setOpen(!open)} tabIndex={rail ? -1 : 0} className="lat-rot mr-1 rounded p-1 text-dim hover:text-fg" aria-label={showSubs ? "Recolher" : "Expandir"}>
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", !showSubs && "-rotate-90")} />
          </button>
        )}
      </div>
      {n.subs && (
        <div className={cn("grid transition-[grid-template-rows] duration-200", showSubs ? "grid-rows-[1fr]" : "grid-rows-[0fr]")} inert={!showSubs}>
          <div className="overflow-hidden">
            <div className="ml-[19px] mt-0.5 space-y-0.5 border-l border-line pl-3">
              {n.subs.map((s) => {
                const on = isActive && hash === s.href.slice(s.href.indexOf("#"));
                return (
                  <Link key={s.href} href={s.href} onClick={announceHash} className={cn("block truncate rounded px-2 py-1 text-[13px]", on ? "text-accent" : "text-muted hover:text-fg")}>
                    {s.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

type BridgeInfo = { mode: "local" | "remote"; online?: boolean; latencyMs?: number };

function SidebarFooter({ rail }: { rail: boolean }) {
  const [bridge, setBridge] = useState<BridgeInfo | null>(null);
  const [qr, setQr] = useState<{ url: string; svg: string } | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let alive = true;
    const check = () => apiFetch<BridgeInfo>("/api/bridge").then((b) => alive && setBridge(b)).catch(() => {});
    check();
    const t = setInterval(check, 30000);
    return () => { alive = false; clearInterval(t); };
  }, []);

  const linha = "flex h-9 w-full items-center gap-3 overflow-hidden rounded-md px-3 text-sm text-muted hover:bg-raised hover:text-fg";
  return (
    <div className="shrink-0 border-t border-line px-3.5 py-2.5">
      {bridge?.mode === "remote" ? (
        <Link href="/diagnostico" title={bridge.online ? "Casa conectada" : "Casa fora do ar"} className={linha}>
          <Globe2 className={cn("h-4 w-4 shrink-0", bridge.online ? "text-ok" : "text-bad")} />
          <span className="lat-rot flex-1 truncate">{bridge.online ? "Casa conectada" : "Casa fora do ar"}</span>
          {bridge.online && bridge.latencyMs !== undefined && <span className="lat-rot font-mono text-xs text-dim">{bridge.latencyMs} ms</span>}
        </Link>
      ) : (
        <>
          <button
            title="Usar no celular"
            onClick={async () => {
              setOpen((o) => !o);
              if (!qr) setQr(await apiFetch<{ url: string; svg: string }>("/api/lan").catch(() => null));
            }}
            className={linha}
          >
            <QrCode className="h-4 w-4 shrink-0" /> <span className="lat-rot truncate">Usar no celular</span>
          </button>
          {open && !rail && (
            <div className="tv-entra space-y-2 px-1 pb-2">
              {qr ? (
                <>
                  <div className="mx-auto w-40 overflow-hidden rounded-md bg-white p-1.5" dangerouslySetInnerHTML={{ __html: qr.svg }} />
                  <p className="break-all font-mono text-[11px] text-muted">{qr.url}</p>
                  <p className="text-[11px] leading-relaxed text-dim">Aponte a câmera do celular, na mesma rede Wi-Fi. No celular, localhost não funciona.</p>
                </>
              ) : (
                <p className="text-xs text-dim">Carregando...</p>
              )}
            </div>
          )}
        </>
      )}
      <Link href="/" title="Voltar ao site" className={linha}>
        <ArrowLeft className="h-4 w-4 shrink-0" /> <span className="lat-rot truncate">Voltar ao site</span>
      </Link>
    </div>
  );
}

function StatusBar() {
  const { state, live, casa, power } = useTv();
  const [teclado, setTeclado] = usePref("lgtv:teclado", false);
  const names = useAppNames();
  const st = STATUS[state?.status ?? "disconnected"];
  const on = state?.status === "connected";
  const app = state?.foregroundApp?.appId;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur md:px-6 2xl:px-8">
      <span className={cn("h-2 w-2 shrink-0 rounded-full", live ? st.dot : casa === "procurando" ? "animate-pulse bg-warn" : "bg-bad")} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-medium">
          {state?.name ?? "TV LG"}
          <span className="ml-2 font-normal text-muted">{live ? st.label : casa === "procurando" ? "Procurando a casa" : "Casa fora do ar"}</span>
        </div>
        <div className="truncate text-xs text-dim">
          {on && app ? `Agora: ${names[app] ?? app}` : state?.error ?? state?.ip ?? ""}
          {on && state?.volume !== undefined && ` · volume ${state.volume}${state.muted ? " (mudo)" : ""}`}
        </div>
      </div>
      <button onClick={openPalette} className="hidden h-9 items-center gap-2 rounded-md border border-line px-3 text-sm text-muted hover:text-fg sm:flex md:hidden" aria-label="Buscar">
        <Search className="h-4 w-4" />
      </button>
      {teclado && (
        <button onClick={() => setTeclado(false)} title="As teclas deste computador estão controlando a TV. Clique para desligar." className="tv-entra hidden h-9 items-center gap-2 rounded-md border border-accent/40 bg-accent/10 px-3 text-sm text-accent hover:bg-accent/20 md:flex">
          <Keyboard className="h-4 w-4" /> Teclado ligado
        </button>
      )}
      <button
        disabled={casa === "fora"}
        onClick={() => power(on ? "off" : "on")}
        className={cn(
          "flex h-9 items-center gap-2 rounded-md border px-3 text-sm transition-colors disabled:opacity-40",
          on ? "border-line bg-raised hover:bg-hover" : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20",
        )}
      >
        <Power className="h-4 w-4" />
        <span className="hidden sm:inline">{on ? "Desligar" : "Ligar"}</span>
      </button>
    </header>
  );
}
