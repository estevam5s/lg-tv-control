import type { Metadata } from "next";
import Script from "next/script";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-400-italic.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-700-italic.css";
import "./site.css";
import { Cabecalho } from "@/components/site/movimento";
import { Rodape } from "@/components/site/rodape";
import ChatSistema from "@/components/chat-sistema";
import { casa } from "@/lib/site";

export const metadata: Metadata = {
  description: casa.resumo,
  openGraph: { type: "website", locale: "pt_BR", siteName: casa.nome, images: ["/brand/compartilhar.png"] },
  twitter: { card: "summary_large_image" },
};

const ficha = {
  "@context": "https://schema.org", "@type": "WebApplication", name: casa.nome, url: casa.url, description: casa.resumo, inLanguage: "pt-BR",
  applicationCategory: "MultimediaApplication", operatingSystem: "Navegador", author: { "@type": "Person", name: "Estevam Souza", url: "https://www.estevamsouza.com.br" },
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <div className="st"><a className="pular" href="#conteudo">Ir para o conteúdo</a><Cabecalho /><main id="conteudo">{children}</main><Rodape /><ChatSistema />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ficha) }} />
    {/* audiência do portal de sistemas: sem cookie, só no site público */}
    <Script src="https://sistemas.estevamsouza.com.br/m.js" data-s="lg-tv-control.vercel.app" strategy="afterInteractive" />
  </div>;
}
