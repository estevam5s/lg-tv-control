import type { Metadata } from "next";
import Link from "next/link";
import * as A from "@/components/site/arte";
import { Acende, Barras, Frase, Surge } from "@/components/site/movimento";
import { Asterisco, Chama, Estrelas, Faq, Guias, Linhas, Mosaico, Ondas, Quatro, Selo, Seta, Titulo, Tres } from "@/components/site/pecas";
import { perguntas, recursos } from "@/lib/site";

export const metadata: Metadata = { title: { absolute: "Sala de Controle: controle a TV LG pelo celular ou computador" }, alternates: { canonical: "/" } };

export default function Inicio() {
  return (
    <>
      <section className="hero"><div className="w">
        <Asterisco /><Ondas /><Estrelas />
        <h1><em>{"-Perdeu o\ncontrole?//"}</em><span>{"A TV obedece\n*daqui mesmo"}</span></h1>
        <div className="base"><Selo href="/como-funciona" rotulo="Ver como funciona" texto="Celular . Computador . TV LG webOS . " /><p>Painel web que controla a TV LG pela rede de casa e, com o computador ligado, de qualquer lugar.</p></div>
        <span className="lado">webOS pela rede</span>
      </div></section>

      <section className="sec"><div className="w">
        <Titulo fundo="A sala">O controle some. O celular está sempre na mão.</Titulo>
        <div className="sobre">
          <div className="fig"><A.Sofa /><Selo href="/instalar" rotulo="Instalar em casa" texto="Instalar em casa . Passo a passo . " cor="f" /></div>
          <div className="t">
            <div><Acende>A TV LG já aceita comandos pela rede. A Sala de Controle conversa com ela nesse idioma: muda o volume, abre a Netflix, troca a entrada, digita no teclado, mostra o que está na tela e guarda sequências para repetir depois.</Acende>
              <div className="ac"><Link className="bt" href="/recursos">Ver recursos<Seta /></Link><Link className="bt2" href="/como-funciona">Como funciona</Link></div></div>
            <div className="duo"><div className="cartao-l"><b>24 telas</b><span>no painel, todas ao alcance da busca ⌘K</span></div><div className="fig"><A.Tv /></div></div>
          </div>
        </div>
      </div></section>

      <section className="sec justa"><div className="w">
        <Titulo fundo="Recursos" texto="Tudo isto existe hoje no painel. Clique para ver em detalhe.">O que dá para fazer sem sair do sofá</Titulo>
        <ul className="chips">{["Controle", "Conteúdo", "Automação", "Sistema"].map((c) => <li key={c}>{c}</li>)}</ul>
        <Linhas itens={recursos.map((r) => { const D = A.artes[r.arte]; return { ...r, arte: <D /> }; })} />
      </div></section>

      <section className="sec justa"><div className="w"><Frase>
        <span className="pal">“Aumenta <i><Seta /></i> o som, </span><span className="pal"><u>troca o</u> <i className="a"><Seta /></i> <b>canal*</b> </span><span className="pal">e desliga <i className="f"><Seta /></i> a TV </span><span className="pal"><b>às onze.”</b></span>
      </Frase></div></section>

      <section className="sec justa"><div className="w">
        <Titulo fundo="Na prática">Cenas de um dia comum com a TV</Titulo>
        <Mosaico colunas={[
          [{ nome: "O jantar ficou pronto", texto: "O recado aparece no canto do filme.", href: "/recursos#automacoes", arte: <A.Aviso />, alta: true }, { nome: "Quanto a TV ficou ligada?", texto: "Horas por dia, apps e horários.", href: "/recursos#sistema", arte: <A.Barras /> }],
          [{ nome: "Que canal era mesmo?", texto: "Lista de canais e entradas na tela do celular.", href: "/recursos#conteudo", arte: <A.Apps /> }, { nome: "Desliga sozinha", texto: "Agende a sequência da hora de dormir.", href: "/recursos#automacoes", arte: <A.Relogio />, alta: true }],
          [{ nome: "Vídeo do computador", texto: "O arquivo vai direto para a TV.", href: "/recursos#conteudo", arte: <A.Enviar />, alta: true }, { nome: "A sua tela inicial", texto: "Relógio, favoritos e papel de parede.", href: "/recursos#visual", arte: <A.Casa /> }],
        ]} />
      </div></section>

      <section className="sec justa"><div className="w"><div className="placa">
        <div className="fig"><A.Celular /><Selo href="/recursos#controle" rotulo="Ver o controle no celular" texto="Gestos . Teclado . Touchpad . Apps . " cor="f" /></div>
        <div><h2 style={{ fontSize: "clamp(1.6rem,3vw,2.6rem)", lineHeight: 1.2, fontWeight: 500, marginBottom: 40 }}>O ritmo do sistema, em segundos</h2>
          <Barras itens={[{ nome: "Espelho da tela", valor: "1 quadro por segundo", v: 0.05 }, { nome: "Estado da TV pela internet", valor: "a cada 2 s", v: 0.1 }, { nome: "Verificação dos horários", valor: "a cada 20 s", v: 1 }]} />
          <Surge><div className="conta"><div><b>14</b><span>telas no painel</span></div><div><b>36</b><span>rotas de API</span></div><div><b>1</b><span>pareamento, só na primeira vez</span></div></div></Surge>
        </div>
      </div></div></section>

      <section className="sec justa"><div className="w">
        <Titulo fundo="De onde" meio>Três lugares para mandar na TV</Titulo>
        <Tres itens={[
          { nome: "No celular", grande: "Wi-Fi", mini: "da casa", texto: "Abra pelo QR code e adicione à tela de início.", lista: ["Tela cheia, com cara de aplicativo", "Direcional ou gestos", "Touchpad e teclado", "Espelho da tela"] },
          { nome: "No computador", grande: "⌘K", mini: "e pronto", fita: "Completo", texto: "O painel inteiro, com menu lateral e busca.", lista: ["Automações e agendamentos", "Piloto automático", "Envio de arquivos", "Console para testar comandos", "Estatísticas de uso"] },
          { nome: "Fora de casa", grande: "Web", mini: "com código", texto: "O site repassa o comando para o computador de casa.", lista: ["Código de acesso obrigatório", "Endereço da casa guardado cifrado", "Depende do computador ligado"] },
        ]} />
      </div></section>

      <section className="sec justa"><div className="w">
        <Titulo fundo="Sem susto" texto="O que protege a sua casa quando a TV passa a atender pela rede.">Cuidados que já vêm ligados</Titulo>
        <Quatro itens={[["O pedido aparece na TV", "Ninguém conecta em silêncio. A primeira conexão precisa ser aceita com o controle na mão."], ["A IA não digita senha", "O piloto só usa teclas de navegação e recusa OK em restaurar, excluir conta ou aceitar tudo."], ["Só entra pela porta certa", "Pedido que chega pela internet sem o segredo da ponte é recusado pelo computador."], ["Os dados ficam em casa", "Pareamento, automações e histórico de uso ficam em arquivos no seu computador."]]} />
      </div></section>

      <section className="sec justa"><div className="w"><Titulo fundo="Dúvidas" meio>Perguntas de quem vai usar</Titulo><Faq itens={perguntas.slice(0, 6)} /><p style={{ textAlign: "center", marginTop: 34 }}><Link className="bt2" href="/perguntas">Todas as perguntas e limites</Link></p></div></section>

      <section className="sec justa"><div className="w">
        <Titulo fundo="Guias">Para entender e montar</Titulo>
        <Guias itens={[
          { tipo: "Instalação", nome: "Do download ao primeiro volume", texto: "Rodar o servidor, aceitar na TV e abrir no celular.", href: "/instalar", arte: <A.Chave /> },
          { tipo: "Acesso remoto", nome: "Como o comando chega em casa", texto: "Site, túnel, computador e TV, um passo de cada vez.", href: "/de-longe", arte: <A.Ponte /> },
          { tipo: "Inteligência artificial", nome: "O piloto que anda nos menus", texto: "O que ele faz, o que ele recusa e quanto pede de você.", href: "/piloto-automatico", arte: <A.Piloto /> },
        ]} />
        <div style={{ height: 90 }} /><Chama titulo="A TV está ligada agora?" href="/painel" botao="Abrir painel" />
      </div></section>
    </>
  );
}
