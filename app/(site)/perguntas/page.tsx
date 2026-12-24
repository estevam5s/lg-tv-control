import type { Metadata } from "next";
import { Bloco, Chama, Faq, Itens, TopoPagina } from "@/components/site/pecas";
import { perguntas } from "@/lib/site";

export const metadata: Metadata = { title: "Perguntas e limites", description: "Compatibilidade, computador ligado, espelho sem som, IA e o que a Sala de Controle não faz.", alternates: { canonical: "/perguntas" } };
export default function Perguntas() {
  return (
    <>
      <TopoPagina nome="Perguntas" titulo={<>O que perguntam e o que <em>não dá</em></>} texto="Melhor saber antes de instalar." />
      <div className="w corpo">
        <Faq itens={perguntas} />
        <Bloco titulo="Limites conhecidos"><Itens itens={[["Espelho", "Cerca de um quadro por segundo e sem som."], ["Tela inicial da LG", "Não é trocada de verdade. A tela própria abre por cima, no navegador da TV."], ["Uma TV por vez", "O pareamento guarda uma TV."], ["Testes", "Feitos em uma única TV, com webOS 3.5."]]} /></Bloco>
        <Chama titulo="Resolvido?" href="/instalar" botao="Instalar em casa" />
      </div>
    </>
  );
}
