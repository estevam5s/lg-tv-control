"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronDown, ChevronsLeft, ChevronsRight, Globe2, MoreHorizontal, Power, QrCode, Search, X } from "lucide-react";
import { useTv } from "./tv-provider";
import { useAppNames } from "./use-apps";
import { CommandPalette, openPalette } from "./command-palette";
import { NAV, type NavItem } from "./nav";
import { Simbolo } from "./site/marca";
import { apiFetch, cn } from "@/lib/client";

const MOBILE_MAIN = ["/painel", "/controle", "/ao-vivo", "/apps"];

const STATUS = {
  connected: { label: "Conectada", dot: "bg-ok" },
  connecting: { label: "Conectando", dot: "bg-warn animate-pulse" },
  pairing: { label: "Aceite na TV", dot: "bg-warn animate-pulse" },
  disconnected: { label: "Desligada ou fora da rede", dot: "bg-dim" },
} as const;

// preferências da barra lateral guardadas no navegador
function usePref<T>(key: string, fallback: T): [T, (v: T) => void] {
  const value = useSyncExternalStore(
    (cb) => {
      window.addEventListener("lgtv-pref", cb);
      window.addEventListener("storage", cb);
      return () => {
        window.removeEventListener("lgtv-pref", cb);
        window.removeEventListener("storage", cb);
      };
    },
    () => localStorage.getItem(key) ?? JSON.stringify(fallback),
    () => JSON.stringify(fallback),
  );
  const set = (v: T) => {
    localStorage.setItem(key, JSON.stringify(v));
    window.dispatchEvent(new Event("lgtv-pref"));
  };
  return [JSON.parse(value) as T, set];
}

/** Avisa a página quando um subitem (#âncora) é clicado: o Next não dispara hashchange. */
function announceHash() {
  setTimeout(() => window.dispatchEvent(new HashChangeEvent("hashchange")), 30);
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const [rail, setRail] = usePref("lgtv:rail", false);
  if (path.startsWith("/login")) return <>{children}</>;

  const active = (href: string) => path === href || path.startsWith(`${href}/`);
  // no celular o /controle é um app de tela cheia com a própria barra
  const fullRemote = path === "/controle";

  return (
    <div className="flex min-h-dvh">
      <aside className={cn("sticky top-0 hidden h-dvh shrink-0 flex-col border-r border-line bg-surface transition-[width] duration-200 md:flex", rail ? "w-[68px]" : "w-64")}>
        <div className={cn("flex h-14 items-center gap-2.5 border-b border-line", rail ? "justify-center px-2" : "px-4")}>
          <div className="grid h-7 w-7 shrink-0 place-items-center rounded bg-accent text-accent-fg">
            <Simbolo className="h-5 w-5" />
          </div>
          {!rail && (
            <div className="min-w-0 flex-1 leading-tight">
              <div className="text-sm font-semibold">Sala de Controle</div>
              <div className="text-[11px] text-muted">TV LG webOS</div>
            </div>
          )}
        </div>

        <div className={cn("pt-3", rail ? "px-2" : "px-3")}>
          <button
            onClick={openPalette}
            title="Buscar (⌘K)"
            className={cn("flex h-9 w-full items-center gap-2 rounded-md border border-line bg-bg text-sm text-dim hover:text-fg", rail ? "justify-center" : "px-2.5")}
          >
            <Search className="h-4 w-4" />
            {!rail && (
              <>
                <span className="flex-1 text-left">Buscar ou executar</span>
                <kbd className="rounded border border-line px-1 font-mono text-[10px]">⌘K</kbd>
              </>
            )}
          </button>
        </div>

        <nav className={cn("flex-1 overflow-y-auto py-3", rail ? "px-2" : "px-3")}>
          {NAV.map((g) => (
            <NavGroupBlock key={g.id} id={g.id} label={g.label} items={g.items} rail={rail} active={active} path={path} />
          ))}
        </nav>

        <SidebarFooter rail={rail} />
        <Link
          href="/"
          title="Voltar ao site"
          className={cn("flex h-11 items-center gap-2 border-t border-line text-sm text-muted hover:bg-raised hover:text-fg", rail ? "justify-center" : "px-5")}
        >
          <ArrowLeft className="h-4 w-4" />
          {!rail && "Voltar ao site"}
        </Link>
        <button
          onClick={() => setRail(!rail)}
          className="flex h-10 items-center justify-center gap-2 border-t border-line text-xs text-muted hover:text-fg"
          title={rail ? "Expandir menu" : "Recolher menu"}
        >
          {rail ? <ChevronsRight className="h-4 w-4" /> : <><ChevronsLeft className="h-4 w-4" /> Recolher</>}
        </button>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className={cn(fullRemote && "hidden md:block")}><StatusBar /></div>
        <main className={cn("mx-auto w-full max-w-[1400px] flex-1 md:px-8 md:pb-10 md:pt-6", fullRemote ? "" : "px-4 pb-28 pt-5")}>{children}</main>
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
    </div>
  );
}

function NavGroupBlock({ id, label, items, rail, active, path }: { id: string; label: string; items: NavItem[]; rail: boolean; active: (h: string) => boolean; path: string }) {
  const [closed, setClosed] = usePref<boolean>(`lgtv:group:${id}`, false);
  return (
    <div className="mb-3">
      {rail ? (
        <div className="mx-auto mb-1.5 h-px w-6 bg-line" />
      ) : (
        <button onClick={() => setClosed(!closed)} className="flex w-full items-center justify-between px-2 pb-1 text-[11px] font-semibold uppercase tracking-wider text-dim hover:text-muted">
          {label}
          <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", closed && "-rotate-90")} />
        </button>
      )}
      {(!closed || rail) && (
        <div className="space-y-0.5">
          {items.map((n) => <NavEntry key={n.href} item={n} rail={rail} isActive={active(n.href)} path={path} />)}
        </div>
      )}
    </div>
  );
}

function NavEntry({ item: n, rail, isActive, path }: { item: NavItem; rail: boolean; isActive: boolean; path: string }) {
  const [open, setOpen] = useState(isActive);
  const [hash, setHash] = useState("");
  useEffect(() => {
    const read = () => setHash(location.hash);
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [path]);
  const showSubs = !rail && n.subs && (open || isActive);

  return (
    <div>
      <div className={cn("group flex items-center rounded-md", isActive ? "bg-raised text-fg" : "text-muted hover:bg-raised/60 hover:text-fg")}>
        <Link href={n.href} title={rail ? `${n.label}: ${n.desc}` : n.desc} className={cn("flex min-w-0 flex-1 items-center gap-2.5 py-2 text-sm", rail ? "justify-center px-0" : "px-2.5")}>
          <n.icon className={cn("h-4 w-4 shrink-0", isActive && "text-accent")} />
          {!rail && <span className="truncate">{n.label}</span>}
        </Link>
        {!rail && n.subs && (
          <button onClick={() => setOpen(!showSubs)} className="mr-1 rounded p-1 text-dim hover:text-fg" aria-label={showSubs ? "Recolher" : "Expandir"}>
            <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", !showSubs && "-rotate-90")} />
          </button>
        )}
      </div>
      {showSubs && (
        <div className="relative ml-[18px] mt-0.5 space-y-0.5 border-l border-line pl-3">
          {n.subs!.map((s) => {
            const on = isActive && hash === s.href.slice(s.href.indexOf("#"));
            return (
              <Link key={s.href} href={s.href} onClick={announceHash} className={cn("block rounded px-2 py-1 text-[13px]", on ? "text-accent" : "text-muted hover:text-fg")}>
                {s.label}
              </Link>
            );
          })}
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

  if (rail) {
    return bridge?.mode === "remote" ? (
      <div className="flex justify-center border-t border-line py-3" title={bridge.online ? "Casa conectada" : "Casa fora do ar"}>
        <Globe2 className={cn("h-4 w-4", bridge.online ? "text-ok" : "text-bad")} />
      </div>
    ) : null;
  }

  return (
    <div className="space-y-1 border-t border-line p-3">
      {bridge?.mode === "remote" && (
        <Link href="/acesso-remoto" className="flex items-center gap-2 rounded-md px-2 py-2 text-xs hover:bg-raised">
          <span className={cn("h-2 w-2 rounded-full", bridge.online ? "bg-ok" : "bg-bad")} />
          <span className="flex-1 text-muted">{bridge.online ? "Casa conectada" : "Casa fora do ar"}</span>
          {bridge.online && bridge.latencyMs !== undefined && <span className="font-mono text-dim">{bridge.latencyMs} ms</span>}
        </Link>
      )}
      {bridge?.mode !== "remote" && (
        <>
          <button
            onClick={async () => {
              setOpen((o) => !o);
              if (!qr) setQr(await apiFetch<{ url: string; svg: string }>("/api/lan").catch(() => null));
            }}
            className="flex w-full items-center gap-2 rounded-md px-2 py-2 text-sm text-muted hover:bg-raised hover:text-fg"
          >
            <QrCode className="h-4 w-4" /> Usar no celular
          </button>
          {open && (
            <div className="space-y-2 px-1 pb-1">
              {qr ? (
                <>
                  <div className="overflow-hidden rounded-md bg-white p-1.5" dangerouslySetInnerHTML={{ __html: qr.svg }} />
                  <p className="break-all font-mono text-[11px] text-muted">{qr.url}</p>
                  <p className="text-[11px] leading-relaxed text-dim">Aponte a câmera do celular (mesma rede Wi-Fi). No celular, localhost não funciona.</p>
                </>
              ) : (
                <p className="text-xs text-dim">Carregando...</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

function StatusBar() {
  const { state, live, power } = useTv();
  const names = useAppNames();
  const st = STATUS[state?.status ?? "disconnected"];
  const on = state?.status === "connected";
  const app = state?.foregroundApp?.appId;

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-bg/90 px-4 backdrop-blur md:px-8">
      <span className={cn("h-2 w-2 shrink-0 rounded-full", live ? st.dot : "bg-bad")} />
      <div className="min-w-0 flex-1 leading-tight">
        <div className="truncate text-sm font-medium">
          {state?.name ?? "TV LG"}
          <span className="ml-2 font-normal text-muted">{live ? st.label : "Servidor offline"}</span>
        </div>
        <div className="truncate text-xs text-dim">
          {on && app ? `Agora: ${names[app] ?? app}` : state?.error ?? state?.ip ?? ""}
          {on && state?.volume !== undefined && ` · volume ${state.volume}${state.muted ? " (mudo)" : ""}`}
        </div>
      </div>
      <button onClick={openPalette} className="hidden h-9 items-center gap-2 rounded-md border border-line px-3 text-sm text-muted hover:text-fg sm:flex md:hidden" aria-label="Buscar">
        <Search className="h-4 w-4" />
      </button>
      <button
        onClick={() => power(on ? "off" : "on")}
        className={cn(
          "flex h-9 items-center gap-2 rounded-md border px-3 text-sm",
          on ? "border-line bg-raised hover:bg-hover" : "border-accent/40 bg-accent/10 text-accent hover:bg-accent/20",
        )}
      >
        <Power className="h-4 w-4" />
        <span className="hidden sm:inline">{on ? "Desligar" : "Ligar"}</span>
      </button>
    </header>
  );
}
