import { LEGAL_LINKS } from "./legal-links";

/** Textos e rotas do site público. Só entra aqui o que o sistema faz de verdade. */
export const casa = {
  nome: "Sala de Controle", curto: "Sala de Controle", url: "https://lg-tv-control.vercel.app", entrar: "/painel", botao: "Abrir painel",
  resumo: "Painel web para controlar uma TV LG webOS pela rede de casa e, com o computador ligado, de qualquer lugar.",
};
export const menu: [string, string][] = [["/", "Início"], ["/recursos", "Recursos"], ["/como-funciona", "Como funciona"], ["/piloto-automatico", "Piloto"], ["/de-longe", "De longe"], ["/instalar", "Instalar"]];
export const menuTodo: [string, string][] = [...menu, ["/perguntas", "Perguntas"], ["/privacidade", "Privacidade"]];
export const rodape = {
  titulo: "Largue o controle, fique no sofá",
  texto: "Abra o painel no celular ou no computador e a TV obedece.",
  selo: ["/painel", "Abrir o painel", "Ligar . Volume . Apps . Canais . "] as [string, string, string],
  colunas: [
    { nome: "O sistema", links: [["/recursos", "Recursos"], ["/piloto-automatico", "Piloto automático"], ["/de-longe", "Controle de longe"]] },
    { nome: "Começar", links: [["/instalar", "Instalar em casa"], ["/como-funciona", "Como funciona"], ["/perguntas", "Perguntas e limites"]] },
    { nome: "Painel", links: [["/painel", "Abrir painel"], ["/controle", "Controle no celular"], ["/ao-vivo", "Ver a tela agora"]] },
    { nome: "Documentos", links: LEGAL_LINKS },
    { nome: "Testado em", links: [], texto: "LG 43LJ551C-SB com webOS 3.5. Outras TVs LG com webOS usam o mesmo protocolo, mas não foram testadas." },
  ] as { nome: string; links: [string, string][]; texto?: string }[],
  nota: "Projeto independente, sem ligação com a LG Electronics.",
};
export const recursos: { nome: string; texto: string; href: string; arte: string }[] = [
  { nome: "Controle remoto", texto: "Direcional, touchpad, teclado e números. No celular vira um aplicativo de tela cheia.", href: "/recursos#controle", arte: "celular" },
  { nome: "Espelho da tela", texto: "Veja o que está passando, cerca de um quadro por segundo, sem levantar para conferir.", href: "/recursos#ao-vivo", arte: "tv" },
  { nome: "Apps, entradas e canais", texto: "Abra a Netflix, troque para o HDMI 2 ou vá direto ao canal da lista.", href: "/recursos#conteudo", arte: "apps" },
  { nome: "Transmitir para a TV", texto: "Mande um vídeo do YouTube, uma página ou um arquivo do computador.", href: "/recursos#conteudo", arte: "enviar" },
  { nome: "Automações com horário", texto: "Sequências de comandos que rodam sozinhas no dia e na hora marcados.", href: "/recursos#automacoes", arte: "relogio" },
  { nome: "Avisos por cima da imagem", texto: "Escreva no celular e o recado aparece no canto da TV.", href: "/recursos#automacoes", arte: "aviso" },
  { nome: "Piloto automático", texto: "Você escreve o objetivo e a IA anda pelos menus, uma tecla por vez, com travas.", href: "/piloto-automatico", arte: "piloto" },
  { nome: "Tela inicial própria", texto: "Relógio, apps favoritos, entradas e papel de parede no lugar da tela da LG.", href: "/recursos#visual", arte: "casa" },
  { nome: "Estatísticas de uso", texto: "Quanto tempo a TV ficou ligada, quais apps e em que horários.", href: "/recursos#sistema", arte: "barras" },
];
export const perguntas: [string, string][] = [
  ["Funciona com qualquer TV LG?", "O sistema fala SSAP, o protocolo das TVs LG com webOS. O teste de verdade foi feito em uma só, a 43LJ551C-SB com webOS 3.5. Em outra versão alguma tela pode se comportar diferente."],
  ["Preciso instalar algo na TV?", "Não. Na primeira conexão a TV mostra um pedido na tela e você aceita com o controle. Depois disso a chave de pareamento fica guardada no computador."],
  ["Precisa de um computador ligado?", "Sim. É ele que conversa com a TV. Pode ser qualquer máquina na mesma rede que rode Node.js. Com o computador desligado, o painel da internet avisa que a casa está fora do ar."],
  ["Dá para ligar a TV pela rede?", "Dá, por Wake-on-LAN. Antes é preciso ativar na TV a opção Ligar via Wi-Fi, que em alguns menus se chama Mobile TV On, e reservar o endereço da TV no roteador."],
  ["O espelho tem som?", "Não. A TV só permite tirar fotos da tela, e cada uma leva cerca de um segundo. Serve para conferir o que está passando, não para assistir."],
  ["A IA é obrigatória?", "Não. Só dois recursos usam IA: o piloto automático e o botão que identifica o filme. Eles pedem uma chave da Anthropic e cada chamada é paga. O resto funciona sem ela."],
  ["Outra pessoa na minha rede consegue abrir o painel?", "Consegue, a não ser que você defina um PIN. No painel da internet o código de acesso é sempre obrigatório."],
  ["Quanto custa?", "Não há plano nem assinatura. Os custos que podem existir são os da chave de IA, se você quiser usar, e a conta de luz do computador."],
];
