import type { Metadata } from "next";
import "@fontsource/poppins/latin-400.css";
import "@fontsource/poppins/latin-400-italic.css";
import "@fontsource/poppins/latin-500.css";
import "@fontsource/poppins/latin-600.css";
import "@fontsource/poppins/latin-700.css";
import "@fontsource/poppins/latin-700-italic.css";
import "./(site)/site.css";
import { Cabecalho } from "@/components/site/movimento";
import { Rodape } from "@/components/site/rodape";
import { Linhas, TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Página não encontrada", robots: { index: false, follow: false } };
export default function NotFound() {
  return (
    <div className="st"><Cabecalho /><main id="conteudo">
      <TopoPagina nome="Erro 404" titulo={<>Sem sinal <em>neste canal</em></>} texto="A página não existe. O endereço pode ter mudado ou ter sido digitado errado." />
      <div className="w corpo"><Linhas itens={[
        { nome: "Início", texto: "O que a Sala de Controle faz.", href: "/" },
        { nome: "Recursos", texto: "Controle, espelho da tela, apps, canais e automações.", href: "/recursos" },
        { nome: "Instalar em casa", texto: "O passo a passo para ligar a TV ao computador.", href: "/instalar" },
        { nome: "Perguntas e limites", texto: "O que funciona, o que não funciona e quanto custa.", href: "/perguntas" },
        { nome: "Painel", texto: "Abrir o controle da TV, com o código de acesso.", href: "/painel" },
      ]} /></div>
    </main><Rodape /></div>
  );
}
