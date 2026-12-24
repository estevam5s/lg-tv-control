import type { Metadata } from "next";
import * as A from "@/components/site/arte";
import { Bloco, Chama, Itens, Selo, TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Recursos", description: "Controle remoto, espelho da tela, apps, canais, transmissão, automações, avisos e estatísticas da TV LG.", alternates: { canonical: "/recursos" } };
const ancora = { scrollMarginTop: 100 };
export default function Recursos() {
  return (
    <>
      <TopoPagina nome="Recursos" titulo={<>Tudo o que o painel <em>manda</em> na TV</>} texto="As telas estão divididas em quatro grupos. A busca ⌘K leva a qualquer uma e também executa comandos." selo={<Selo href="/painel" rotulo="Abrir o painel" texto="Abrir o painel . Abrir o painel . " />} />
      <div className="w corpo">
        <div id="controle" style={ancora}><Bloco titulo="Controle remoto" texto="No computador ou em tela cheia no celular." arte={<A.Celular />}><Itens itens={[["Direcional e botões", "Setas, OK, voltar, início, volume, mudo e troca de canal."], ["Touchpad", "Move o cursor que aparece na TV, com clique e rolagem."], ["Teclado", "Digita na busca da Netflix ou do YouTube sem escolher letra por letra."], ["Números", "Vai direto ao canal digitado."], ["Ligar pela rede", "Usa Wake-on-LAN quando a opção está ativa na TV."]]} /></Bloco></div>
        <div id="ao-vivo" style={ancora}><Bloco titulo="Ao vivo" texto="Uma foto da tela por segundo, sem som." arte={<A.Tv />}><Itens itens={[["Espelho", "Mostra o que está passando. Na TV testada funciona até com a Netflix aberta."], ["O que está passando?", "Manda o quadro atual para a IA e recebe título, ano, tipo e sinopse. Precisa de chave da Anthropic."]]} /></Bloco></div>
        <div id="conteudo" style={ancora}><Bloco titulo="Apps, canais e transmissão" texto="Do aplicativo ao arquivo do computador." arte={<A.Enviar />}><Itens itens={[["Aplicativos", "Lista os instalados na TV, abre e fecha."], ["Entradas", "HDMI e TV ao vivo com os nomes que a TV informa."], ["Canais", "Lista de canais para abrir com um toque."], ["YouTube", "Cole o endereço e o vídeo abre no app da TV."], ["Página da web", "Abre qualquer endereço no navegador da TV."], ["Arquivos", "Vídeo, foto e música servidos direto do computador. Pela internet, o envio vai até 4,5 MB."]]} /></Bloco></div>
        <div id="automacoes" style={ancora}><Bloco titulo="Automações e avisos" texto="O que você repete todo dia vira um botão." arte={<A.Relogio />}><Itens itens={[["Sequências", "Junte comandos: ligar, esperar, abrir o app, ajustar o volume."], ["Horários", "Escolha dia e hora. O servidor confere a agenda a cada 20 segundos."], ["Mensagens", "Um aviso curto por cima da imagem, sem parar o que está passando."]]} /></Bloco></div>
        <div id="visual" style={ancora}><Bloco titulo="Visual da TV" texto="Uma tela inicial feita por você." arte={<A.Casa />}><Itens itens={[["Relógio e favoritos", "Escolha os apps, as entradas e as automações que aparecem."], ["Tema e papel de parede", "Cores prontas ou a sua imagem."], ["Abrir ao ligar", "A tela pode abrir sozinha. O botão Home do controle volta para a tela original da LG."]]} /></Bloco></div>
        <div id="sistema" style={ancora}><Bloco titulo="Sistema e números" texto="Para saber o que acontece por baixo." arte={<A.Barras />}><Itens itens={[["Estatísticas", "Tempo de uso, apps mais vistos e horários."], ["Conexão", "Endereço da TV, novo pareamento e busca na rede."], ["Informações", "Modelo, versão e dados que a TV publica."], ["Console", "Envie um comando SSAP e veja a resposta."], ["Registro", "O que foi enviado, quando e com qual resultado."]]} /></Bloco></div>
        <Chama titulo="Pronto para testar na sua?" href="/instalar" botao="Instalar em casa" />
      </div>
    </>
  );
}
