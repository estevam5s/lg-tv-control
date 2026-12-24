import type { Metadata } from "next";
import * as A from "@/components/site/arte";
import { Bloco, Chama, Itens, Selo, TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Piloto automático", description: "Você escreve o objetivo e a IA navega nos menus da TV, uma tecla por vez, com travas de segurança.", alternates: { canonical: "/piloto-automatico" } };
export default function Piloto() {
  return (
    <>
      <TopoPagina nome="Piloto automático" titulo={<>Diga o que quer. A IA <em>acha o menu</em></>} texto="“Mude o modo de imagem para Cinema.” O piloto olha a tela, aperta uma tecla, olha de novo e segue até chegar lá." selo={<Selo href="/piloto" rotulo="Abrir o piloto" texto="Uma tecla por vez . Uma tecla por vez . " cor="f" />} />
      <div className="w corpo">
        <Bloco titulo="Passo a passo" texto="Você acompanha tudo na tela e pode parar quando quiser." arte={<A.Piloto />}><Itens numero itens={[["Objetivo", "Escreva em português o que deve mudar."], ["Foto da tela", "O sistema captura o que a TV está mostrando."], ["Uma tecla", "A IA escolhe a próxima tecla do controle: seta, OK, voltar ou menu."], ["Conferência", "Nova foto, nova decisão, até chegar ou atingir o limite de passos."]]} /></Bloco>
        <Bloco titulo="O que ele não faz" texto="As travas ficam no servidor, não no texto enviado à IA."><Itens itens={[["Digitar senha", "As teclas de número são bloqueadas."], ["Restaurar de fábrica", "OK é recusado quando o item fala em restaurar ou redefinir."], ["Excluir conta ou aceitar tudo", "Também recusado, assim como segurança e atualização de software."], ["Rodar sem fim", "Há um limite de passos e um botão Parar."]]} /></Bloco>
        <Bloco titulo="O que ele precisa"><div className="aviso">Uma chave da Anthropic no computador de casa. Cada passo manda uma foto da tela para a IA e é cobrado na sua conta de lá. Sem a chave, o resto do painel funciona normalmente.</div></Bloco>
        <Chama titulo="Prefere fazer na mão?" href="/recursos#controle" botao="Ver o controle remoto" />
      </div>
    </>
  );
}
