import type { Metadata } from "next";
import * as A from "@/components/site/arte";
import { Bloco, Chama, Itens, Selo, Tabela, TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Como funciona", description: "Do toque no celular ao comando na TV: pareamento, conexão, estado em tempo real e automações.", alternates: { canonical: "/como-funciona" } };
export default function Como() {
  return (
    <>
      <TopoPagina nome="Como funciona" titulo={<>Do toque ao <em>volume</em></>} texto="Um servidor pequeno roda no computador de casa, mantém uma conversa aberta com a TV e entrega o painel para o navegador." selo={<Selo href="/instalar" rotulo="Instalar em casa" texto="Instalar em casa . Passo a passo . " cor="a" />} />
      <div className="w corpo">
        <Bloco titulo="O caminho de um comando" texto="Dentro de casa, tudo acontece na sua rede." arte={<A.Tv />}><Itens numero itens={[["Você toca", "O navegador envia o comando ao servidor no computador."], ["O servidor fala com a TV", "Pela conexão SSAP, um WebSocket que fica sempre aberto."], ["A TV responde", "Volume, aplicativo e canal voltam assim que mudam."], ["O painel atualiza", "O estado chega em tempo real. Se a conexão cair, vira consulta a cada 2 segundos."]]} /></Bloco>
        <Bloco titulo="A primeira conexão" texto="Uma vez só, com o controle na mão." arte={<A.Chave />}><Itens itens={[["Procurar", "O servidor encontra a TV na rede por SSDP, ou você informa o endereço."], ["Aceitar", "A TV pergunta se pode conectar. Escolha Sim."], ["Guardar", "A chave de pareamento fica em um arquivo no computador e fora do código publicado."], ["Repetir se precisar", "Trocou de TV? Em Sistema, Conexão, dá para parear outra vez."]]} /></Bloco>
        <Bloco titulo="As peças" texto="Para quem gosta de saber os nomes."><Tabela cab={["Peça", "Serve para", "Como"]} linhas={[["SSAP", "Comandos da TV", "WebSocket na porta 3000 da TV"], ["Socket de ponteiro", "Botões, cursor e rolagem", "Conexão separada, mais rápida"], ["Wake-on-LAN", "Ligar a TV", "Pacote enviado ao endereço físico dela"], ["SSDP", "Achar a TV", "Pergunta feita à rede inteira"], ["SSE", "Mostrar o estado na hora", "O servidor empurra as mudanças para o navegador"], ["Agenda", "Automações com horário", "Conferida a cada 20 s"]]} /></Bloco>
        <Bloco titulo="Onde o servidor precisa estar"><div className="aviso">Na mesma rede da TV. Se o computador estiver em outra rede, como a de visitantes, a TV não aparece. O painel roda em Next.js e React e foi escrito em TypeScript.</div></Bloco>
        <Chama titulo="Quer usar fora de casa?" href="/de-longe" botao="Ver o acesso remoto" />
      </div>
    </>
  );
}
