import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TopoPagina } from "@/components/site/pecas";
import { Corpo } from "@/components/site/legal";
import { LEGAL, LEGAL_DATA, docLegal, enderecoLegal } from "@/lib/legal";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => LEGAL.filter((d) => d.secoes).map((d) => ({ slug: d.slug }));
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params, d = docLegal(slug);
  return d ? { title: d.titulo, description: `${d.resumo} Documento da Sala de Controle, atualizado em ${LEGAL_DATA}.`, alternates: { canonical: `/legal/${slug}` } } : {};
}
export default async function Documento({ params }: Props) {
  const d = docLegal((await params).slug);
  if (!d) notFound();
  return (
    <>
      <TopoPagina nome={d.titulo} titulo={d.titulo} texto={`Atualizado em ${LEGAL_DATA}.`} />
      <div className="w corpo"><div className="prosa">
        {d.secoes!.map((s) => <section key={s.h} className="prosa"><h2>{s.h}</h2><Corpo s={s} /></section>)}
        <h2>Outros documentos</h2>
        <ul className="pontos">{LEGAL.filter((x) => x !== d).map((x) => <li key={x.slug}><Link href={enderecoLegal(x)}>{x.titulo}</Link></li>)}</ul>
      </div></div>
    </>
  );
}
