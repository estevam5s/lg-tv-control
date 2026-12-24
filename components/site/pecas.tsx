import Link from "next/link";
import type { ReactNode } from "react";

/** Peças fixas do site: ícones, selo giratório, títulos e seções. O que tem movimento fica em movimento.tsx. */
export const Seta = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 19 19 5M8 5h11v11" /></svg>;
export const Certo = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="m4 12.5 5.2 5.2L20 7" /></svg>;
const Baixo = () => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="m5 9 7 7 7-7" /></svg>;

export function Selo({ href, texto, rotulo, cor = "" }: { href: string; texto: string; rotulo: string; cor?: "" | "f" | "a" }) {
  const id = `selo-${texto.replace(/\W/g, "").slice(0, 14)}-${cor}`;
  return (
    <Link href={href} className={`selo ${cor}`} aria-label={rotulo}>
      <svg viewBox="0 0 150 150" aria-hidden="true"><defs><path id={id} d="M75 75m-60 0a60 60 0 1 1 120 0a60 60 0 1 1-120 0" /></defs><text textLength="372" lengthAdjust="spacing"><textPath href={`#${id}`}>{texto}</textPath></text></svg>
      <i><Seta /></i>
    </Link>
  );
}

export function Titulo({ fundo, children, texto, meio }: { fundo: string; children: ReactNode; texto?: ReactNode; meio?: boolean }) {
  return <div className={`tit ${meio ? "meio" : ""}`}><span className="fant" aria-hidden="true">{fundo}</span><h2>{children}</h2>{texto && <p>{texto}</p>}</div>;
}

const raios = Array.from({ length: 8 }, (_, i) => <rect key={i} x="88" y="4" width="24" height="96" rx="4" transform={`rotate(${i * 45} 100 100)`} />);
export const Asterisco = () => <svg className="aster" viewBox="0 0 200 200" fill="currentColor" aria-hidden="true">{raios}</svg>;
export const Estrelas = () => <svg className="estrelas" viewBox="0 0 100 80" fill="currentColor" aria-hidden="true"><path d="M70 0c1 16 6 21 26 24-20 4-26 9-30 30C64 35 60 30 40 27 61 22 66 17 70 0Z" /><path d="M28 40c0 11 4 14 17 16-14 3-18 7-21 21-1-13-4-16-18-18 15-3 19-7 22-19Z" /></svg>;

/** Tecido de linhas do topo, calculado: nenhuma imagem de banco. */
export function Ondas() {
  const linhas = Array.from({ length: 46 }, (_, i) => {
    let d = "";
    for (let x = 0; x <= 560; x += 14) {
      const t = x / 560;
      const y = 30 + i * 6.6 + Math.sin(t * 5.2 + i * 0.085) * (46 - i * 0.4) + Math.sin(t * 11 - i * 0.16) * 13;
      d += `${x ? "L" : "M"}${x} ${y.toFixed(1)}`;
    }
    return <path key={i} d={d} opacity={(0.16 + 0.75 * Math.abs(Math.sin(i * 0.17 + 0.5))).toFixed(2)} />;
  });
  return <svg className="ondas" viewBox="0 0 560 400" fill="none" stroke="#e9e9e9" strokeWidth="1.9" aria-hidden="true"><defs><clipPath id="corte-ondas"><rect y="20" width="560" height="330" rx="4" /></clipPath></defs><g clipPath="url(#corte-ondas)">{linhas}</g></svg>;
}

export type Linha = { nome: string; texto: string; href?: string; arte?: ReactNode };
export function Linhas({ itens }: { itens: Linha[] }) {
  return <ul className="linhas">{itens.map((i) => {
    const dentro = <><h3>{i.nome}</h3><p>{i.texto}</p>{i.arte && <span className="mini" aria-hidden="true">{i.arte}</span>}<span className="q"><Seta /></span></>;
    return <li key={i.nome}>{i.href ? <Link href={i.href}>{dentro}</Link> : <div className="ln">{dentro}</div>}</li>;
  })}</ul>;
}

export type Peca = { nome: string; texto: string; href: string; arte: ReactNode; alta?: boolean };
export function Mosaico({ colunas }: { colunas: Peca[][] }) {
  return <div className="mosaico">{colunas.map((c, k) => <div key={k}>{c.map((p) => (
    <Link key={p.nome} href={p.href} className={`peca ${p.alta ? "alta" : ""}`}>{p.arte}<div className="leg"><div><h3>{p.nome}</h3><p>{p.texto}</p></div><span className="q"><Seta /></span></div></Link>
  ))}</div>)}</div>;
}

export function Tres({ itens }: { itens: { nome: string; grande: string; mini?: string; texto: string; lista: string[]; fita?: string }[] }) {
  return <div className="tres">{itens.map((i) => <article key={i.nome}>{i.fita && <span className="fita">{i.fita}</span>}<h3>{i.nome}</h3><div className="gr">{i.grande}{i.mini && <small>{i.mini}</small>}</div><p>{i.texto}</p><ul>{i.lista.map((l) => <li key={l}><Certo />{l}</li>)}</ul></article>)}</div>;
}
export const Quatro = ({ itens }: { itens: [string, string][] }) => <ul className="quatro">{itens.map(([n, t]) => <li key={n}><h3>{n}</h3><p>{t}</p></li>)}</ul>;
export const Faq = ({ itens }: { itens: [string, string][] }) => <div className="faq">{itens.map(([p, r], i) => <details key={p} open={i === 0}><summary>{p}<Baixo /></summary><p>{r}</p></details>)}</div>;
export function Guias({ itens }: { itens: { tipo: string; nome: string; texto: string; href: string; arte: ReactNode }[] }) {
  return <div className="guias">{itens.map((g) => <Link key={g.nome} href={g.href} className="guia">{g.arte}<div><small>{g.tipo}</small><h3>{g.nome}</h3><p>{g.texto}</p></div></Link>)}</div>;
}

export function TopoPagina({ nome, titulo, texto, selo }: { nome: string; titulo: ReactNode; texto: string; selo?: ReactNode }) {
  return <section className="topo-p"><div className="w"><div><nav className="migalha" aria-label="Você está em"><Link href="/">Início</Link><span>/</span><span>{nome}</span></nav><h1>{titulo}</h1><p>{texto}</p></div>{selo}</div></section>;
}
export function Bloco({ titulo, texto, arte, children }: { titulo: string; texto?: string; arte?: ReactNode; children: ReactNode }) {
  return <section className="bloco"><div><h2>{titulo}</h2>{texto && <p>{texto}</p>}{arte}</div><div>{children}</div></section>;
}
export const Itens = ({ itens, numero }: { itens: [string, string][]; numero?: boolean }) => <ul className={`itens ${numero ? "n" : ""}`}>{itens.map(([n, t], i) => <li key={n}>{numero && <i>{i + 1}</i>}<b>{n}</b><span>{t}</span></li>)}</ul>;
export const Tabela = ({ cab, linhas }: { cab: string[]; linhas: string[][] }) => <div className="tab" tabIndex={0} role="region" aria-label={cab.join(", ")}><table><thead><tr>{cab.map((c) => <th key={c}>{c}</th>)}</tr></thead><tbody>{linhas.map((l) => <tr key={l[0]}>{l.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody></table></div>;
export const Chama = ({ titulo, href, botao }: { titulo: string; href: string; botao: string }) => <div className="chama"><h2>{titulo}</h2><Link className="bt" href={href}>{botao}<Seta /></Link></div>;
