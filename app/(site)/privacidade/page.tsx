import type { Metadata } from "next";
import { TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Privacidade", description: "O que fica no seu computador, o que passa pela internet e o que vai para a IA.", alternates: { canonical: "/privacidade" } };
export default function Privacidade() {
  return (
    <>
      <TopoPagina nome="Privacidade" titulo={<>O que fica <em>em casa</em></>} texto="Atualizado em 29 de dezembro de 2026." />
      <div className="w corpo"><div className="prosa">
        <h2>Este site</h2><p>As páginas públicas não usam cookies e não pedem dados. O chat é opcional. A medição de audiência é própria e conta páginas vistas, cliques, tempo de tela, aparelho, site de origem e país, estado e cidade aproximados. O IP é usado só na hora para achar a região e não é guardado. Esses números somem depois de 180 dias, e o sinal Global Privacy Control do navegador desliga a medição. A hospedagem é da Vercel, que registra os acessos por segurança.</p>
        <h2>O chat</h2><p>Conversa do chat: o que você escrever, os arquivos que mandar e o e-mail, se você deixar. Serve para responder e retomar o assunto, e fica no servidor de atendimento do responsável (Chatwoot, na Contabo). Não mande senha nem documento. Se você mandar mensagem no chat, o navegador guarda o código da conversa, para você continuar de onde parou. Sem mensagem, nada é guardado pelo chat.</p>
        <h2>O painel</h2><p>Ao entrar com o código, um cookie de sessão fica no aparelho por 6 meses. O navegador guarda também preferências do menu, como o tamanho da barra lateral.</p>
        <h2>No computador de casa</h2><p>Pareamento, automações, registro de comandos e histórico de uso ficam em arquivos locais. Eles não são publicados com o site. Para apagar, exclua a pasta de dados.</p>
        <h2>Pela internet</h2><p>No acesso remoto, comandos e imagens da tela passam pela Vercel e por um túnel da Cloudflare até o computador. O endereço da casa é guardado cifrado.</p>
        <h2>Inteligência artificial</h2><p>Só quando você usa o piloto automático ou pede para identificar o que está passando, uma foto da tela é enviada à Anthropic. Se houver algo pessoal na tela, vai junto.</p>
        <h2>A TV</h2><p>O sistema não controla o que a própria LG ou os aplicativos instalados coletam. Isso se ajusta nos menus de privacidade da TV.</p>
      </div></div>
    </>
  );
}
