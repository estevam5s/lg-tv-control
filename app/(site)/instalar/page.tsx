import type { Metadata } from "next";
import * as A from "@/components/site/arte";
import { Bloco, Chama, Itens, Selo, TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Instalar em casa", description: "Rodar o servidor, parear com a TV LG, abrir no celular e ligar o acesso pela internet.", alternates: { canonical: "/instalar" } };
export default function Instalar() {
  return (
    <>
      <TopoPagina nome="Instalar" titulo={<>Do zero ao <em>primeiro volume</em></>} texto="Você precisa do código do projeto, de um computador com Node.js e de uma TV LG com webOS na mesma rede." selo={<Selo href="/perguntas" rotulo="Ver perguntas" texto="Ficou em dúvida . Ficou em dúvida . " />} />
      <div className="w corpo">
        <Bloco titulo="1. Rodar o servidor" texto="Na pasta do projeto."><pre>{"npm install\nnpm run build\nnpm start"}</pre><p style={{ marginTop: 18, color: "#bdbdbd" }}>O painel abre em http://localhost:4747 neste computador.</p></Bloco>
        <Bloco titulo="2. Aceitar na TV" arte={<A.Chave />}><Itens itens={[["Ligue a TV", "Computador e TV na mesma rede."], ["Abra o painel", "A TV mostra um pedido de conexão."], ["Escolha Sim", "Use o controle original. É a única vez que ele faz falta."]]} /></Bloco>
        <Bloco titulo="3. Ligar pela rede" texto="Opcional, para acordar a TV desligada."><Itens itens={[["Na TV", "Configurações, Geral, Ligar via Wi-Fi. Em alguns modelos o nome é Mobile TV On."], ["No roteador", "Reserve o endereço da TV para ele não mudar."]]} /></Bloco>
        <Bloco titulo="4. No celular" arte={<A.Celular />}><Itens itens={[["Leia o QR code", "Em Usar no celular, no rodapé do menu do painel."], ["Adicione à tela de início", "O controle passa a abrir em tela cheia, como aplicativo."], ["Não use localhost", "No celular esse endereço é o próprio celular. Use o que o painel mostra."]]} /></Bloco>
        <div id="ponte" style={{ scrollMarginTop: 100 }}><Bloco titulo="5. Abrir pela internet" texto="Opcional. Servidor e ponte juntos."><pre>npm run casa</pre><p style={{ marginTop: 18, color: "#bdbdbd" }}>É preciso ter o cloudflared instalado e as chaves do projeto configuradas. O passo completo está no README.</p></Bloco></div>
        <Bloco titulo="Quer um PIN em casa?"><p style={{ color: "#bdbdbd", marginBottom: 16 }}>Sem ele, qualquer pessoa na sua rede abre o painel. Crie o arquivo .env.local com:</p><pre>TV_PIN=escolha-o-seu</pre></Bloco>
        <Chama titulo="Já está rodando?" href="/painel" botao="Abrir painel" />
      </div>
    </>
  );
}
