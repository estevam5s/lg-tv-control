import Link from "next/link";
import { Selo } from "./pecas";
import { Simbolo } from "./marca";
import { casa, rodape } from "@/lib/site";

export function Rodape() {
  return (
    <footer className="pe"><div className="w">
      <div className="topo"><div><h2>{rodape.titulo}</h2><p>{rodape.texto}</p></div><div className="bolas"><Selo href={rodape.selo[0]} rotulo={rodape.selo[1]} texto={rodape.selo[2]} cor="a" /></div></div>
      <div className="mapa">{rodape.colunas.map((c) => <div key={c.nome}><h3>{c.nome}</h3>{c.links.map(([h, n]) => <Link key={h} href={h} prefetch={false}>{n}</Link>)}{c.texto && <p>{c.texto}</p>}</div>)}</div>
      <div className="nome" aria-hidden="true"><Simbolo />{casa.curto}</div>
      <div className="fim"><span>{rodape.nota}</span><Link href="/privacidade">Privacidade</Link></div>
    </div></footer>
  );
}
