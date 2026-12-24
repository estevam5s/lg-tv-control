import type { Metadata } from "next";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-400-italic.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-700-italic.css";
import "./site.css";
import { Cabecalho } from "@/components/site/movimento";
import { Rodape } from "@/components/site/rodape";
import { casa } from "@/lib/site";

export const metadata: Metadata = {
  description: casa.resumo,
  openGraph: { type: "website", locale: "pt_BR", siteName: casa.nome, images: ["/brand/compartilhar.png"] },
  twitter: { card: "summary_large_image" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <div className="st"><a className="pular" href="#conteudo">Ir para o conteúdo</a><Cabecalho /><main id="conteudo">{children}</main><Rodape /></div>;
}
