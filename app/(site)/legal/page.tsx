import type { Metadata } from "next";
import { Linhas, TopoPagina } from "@/components/site/pecas";
import { LEGAL, LEGAL_DATA, enderecoLegal } from "@/lib/legal";

export const metadata: Metadata = { title: "Documentos legais", description: "Termos de uso, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança da Sala de Controle.", alternates: { canonical: "/legal" } };
export default function Legal() {
  return (
    <>
      <TopoPagina nome="Documentos legais" titulo={<>As regras <em>em linguagem simples</em></>} texto={`Atualizados em ${LEGAL_DATA}.`} />
      <div className="w corpo"><Linhas itens={LEGAL.map((d) => ({ nome: d.titulo, texto: d.resumo, href: enderecoLegal(d) }))} /></div>
    </>
  );
}
