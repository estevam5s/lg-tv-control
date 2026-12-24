"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Simbolo } from "./marca";
import { Seta } from "./pecas";
import { casa, menu, menuTodo } from "@/lib/site";

/** Texto que acende palavra por palavra conforme a página rola. */
export function Acende({ children, className = "acende" }: { children: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useAcende(ref, "span");
  return <p ref={ref} className={className}>{children.split(" ").map((p, i) => <span key={i}>{p} </span>)}</p>;
}
export function Frase({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useAcende(ref, ".pal");
  return <p ref={ref} className="frase">{children}</p>;
}
function useAcende(ref: React.RefObject<HTMLElement | null>, alvo: string) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ps = [...el.querySelectorAll(alvo)];
    let q = 0;
    const roda = () => {
      q = 0;
      const r = el.getBoundingClientRect(), h = innerHeight;
      const t = (h * 0.88 - r.top) / (h * 0.42 + r.height * 0.6);
      ps.forEach((p, i) => p.classList.toggle("on", t * ps.length > i));
    };
    const pede = () => { q ||= requestAnimationFrame(roda); };
    roda();
    addEventListener("scroll", pede, { passive: true });
    addEventListener("resize", pede);
    return () => { removeEventListener("scroll", pede); removeEventListener("resize", pede); cancelAnimationFrame(q); };
  }, [ref, alvo]);
}

/** Entrada das seções. Sem JavaScript, tudo já aparece. */
export function Surge({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add("mov");
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.add("on"); o.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return <div ref={ref}>{children}</div>;
}

/** Barras de comparação: v vai de 0 a 1 e o texto diz o valor de verdade. */
export function Barras({ itens }: { itens: { nome: string; valor: string; v: number }[] }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || el.getBoundingClientRect().top < innerHeight) return;
    el.classList.add("espera");
    const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { el.classList.remove("espera"); o.disconnect(); } }, { threshold: 0.3 });
    o.observe(el);
    return () => o.disconnect();
  }, []);
  return <ul ref={ref} className="barras">{itens.map((i) => <li key={i.nome}><div><span>{i.nome}</span><span>{i.valor}</span></div><div className="bar" style={{ "--v": i.v } as React.CSSProperties} /></li>)}</ul>;
}

export function Cabecalho() {
  const rota = usePathname();
  const [aberta, setAberta] = useState(false);
  const fecha = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!aberta) return;
    fecha.current?.focus();
    const t = (e: KeyboardEvent) => e.key === "Escape" && setAberta(false);
    addEventListener("keydown", t);
    document.documentElement.style.overflow = "hidden";
    return () => { removeEventListener("keydown", t); document.documentElement.style.overflow = ""; };
  }, [aberta]);
  return (
    <>
      <header className="cab"><div className="w">
        <Link href="/" className="marca" aria-label={`${casa.nome}, início`}><Simbolo /><span>{casa.nome}</span></Link>
        <nav aria-label="Principal">{menu.map(([h, n]) => <Link key={h} href={h} aria-current={rota === h ? "page" : undefined}>{n}</Link>)}</nav>
        <Link href={casa.entrar} className="bt" prefetch={false}>{casa.botao}<Seta /></Link>
        <button className="abre" onClick={() => setAberta(true)} aria-label="Abrir menu" aria-expanded={aberta}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
      </div></header>
      {aberta && <div className="gaveta" role="dialog" aria-modal="true" aria-label="Menu" onClick={() => setAberta(false)}><div onClick={(e) => e.stopPropagation()}>
        <header><span className="marca"><Simbolo />{casa.nome}</span><button ref={fecha} className="abre" onClick={() => setAberta(false)} aria-label="Fechar menu"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 6 12 12M18 6 6 18" /></svg></button></header>
        <ul>{menuTodo.map(([h, n]) => <li key={h}><Link href={h} onClick={() => setAberta(false)}>{n}</Link></li>)}</ul>
        <p>{casa.resumo}</p>
        <Link href={casa.entrar} className="bt" prefetch={false} style={{ justifyContent: "space-between" }}>{casa.botao}<Seta /></Link>
      </div></div>}
    </>
  );
}
