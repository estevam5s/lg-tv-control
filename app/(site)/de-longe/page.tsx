import type { Metadata } from "next";
import * as A from "@/components/site/arte";
import { Bloco, Chama, Itens, Selo, Tabela, TopoPagina } from "@/components/site/pecas";

export const metadata: Metadata = { title: "Controle de longe", description: "Como o site repassa os comandos para o computador de casa e o que protege esse caminho.", alternates: { canonical: "/de-longe" } };
export default function DeLonge() {
  return (
    <>
      <TopoPagina nome="De longe" titulo={<>Na rua, com a TV <em>em casa</em></>} texto="O painel publicado na internet não guarda nada da sua TV. Ele recebe o comando e repassa ao computador de casa, que faz o resto." selo={<Selo href="/acesso-remoto" rotulo="Abrir o acesso remoto" texto="Casa conectada . Casa conectada . " cor="a" />} />
      <div className="w corpo">
        <Bloco titulo="Por onde passa" arte={<A.Ponte />}><Itens numero itens={[["Código de acesso", "O site só abre o painel para quem digita o código. Cinco erros seguidos pausam as tentativas por 15 minutos."], ["Endereço da casa", "O computador publica o próprio endereço cifrado e renova a cada cinco minutos."], ["Túnel", "Uma conexão aberta de dentro para fora. Nenhuma porta do roteador precisa ser liberada."], ["Segredo da ponte", "O computador recusa qualquer pedido do túnel que chegue sem ele."]]} /></Bloco>
        <Bloco titulo="Em casa e de longe" texto="Quase igual, com três diferenças."><Tabela cab={["", "Na rede de casa", "Pela internet"]} linhas={[["Estado da TV", "Em tempo real", "Atualiza a cada 2 s"], ["Envio de arquivo", "Do próprio computador", "Até 4,5 MB"], ["Entrada", "Livre, ou PIN se você definir", "Código sempre obrigatório"], ["Computador", "Ligado", "Ligado e com a ponte aberta"]]} /></Bloco>
        <Bloco titulo="Quando não funciona"><div className="aviso">Computador desligado, sem internet ou sem a ponte: o painel mostra “Casa fora do ar” e nenhum comando sai. Não existe caminho alternativo.</div></Bloco>
        <Chama titulo="Ligar a ponte leva um comando" href="/instalar#ponte" botao="Ver qual" />
      </div>
    </>
  );
}
