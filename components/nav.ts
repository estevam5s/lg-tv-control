import {
  AppWindow, BarChart3, Bot, Cable, CalendarClock, Camera, Cast, Clapperboard, FileText, Gamepad2, Globe2, Hourglass, Keyboard, LayoutGrid,
  MessageSquareText, MonitorPlay, Moon, Palette, Settings2, Star, Stethoscope, Volume2, Workflow,
  type LucideIcon,
} from "lucide-react";

export type NavSub = { label: string; href: string; keywords?: string };
export type NavItem = { href: string; label: string; short?: string; icon: LucideIcon; desc: string; subs?: NavSub[]; keywords?: string };
export type NavGroup = { id: string; label: string; items: NavItem[] };

/** Mapa único de rotas: alimenta a barra lateral, o menu do celular e a busca (⌘K). */
export const NAV: NavGroup[] = [
  {
    id: "controle",
    label: "Controle",
    items: [
      { href: "/painel", label: "Painel", icon: LayoutGrid, desc: "Agora na TV, som, entradas e atalhos", keywords: "inicio dashboard volume" },
      {
        href: "/controle", label: "Controle remoto", short: "Controle", icon: Gamepad2, desc: "Direcional, touchpad, teclado e números",
        subs: [
          { label: "Botões", href: "/controle#botoes" },
          { label: "Touchpad", href: "/controle#touchpad", keywords: "mouse cursor" },
          { label: "Teclado", href: "/controle#teclado", keywords: "digitar texto" },
          { label: "Números", href: "/controle#numeros" },
        ],
      },
      { href: "/ao-vivo", label: "Ao vivo", icon: MonitorPlay, desc: "Espelho da tela e o que está passando", keywords: "espelho tela filme identificar" },
      { href: "/som", label: "Som", icon: Volume2, desc: "Volume, saída de áudio, níveis e teto", keywords: "audio mudo caixa soundbar" },
      { href: "/dormir", label: "Dormir", icon: Moon, desc: "Desligar sozinha, na hora ou aos poucos", keywords: "timer desligar noite sono" },
      { href: "/atalhos", label: "Teclado do computador", short: "Teclado", icon: Keyboard, desc: "Controlar a TV com as teclas do Mac", keywords: "atalhos teclas setas" },
    ],
  },
  {
    id: "conteudo",
    label: "Conteúdo",
    items: [
      { href: "/favoritos", label: "Favoritos", icon: Star, desc: "Apps, canais e sites a uma tecla", keywords: "atalhos preferidos" },
      { href: "/apps", label: "Apps", icon: AppWindow, desc: "Abrir e fechar apps instalados" },
      {
        href: "/canais", label: "Entradas e canais", short: "Canais", icon: Cable, desc: "HDMI, TV ao vivo e lista de canais",
        subs: [
          { label: "Entradas", href: "/canais#entradas", keywords: "hdmi" },
          { label: "Canais", href: "/canais#canais", keywords: "tv aberta" },
        ],
      },
      {
        href: "/midia", label: "Transmitir", icon: Cast, desc: "YouTube, sites e arquivos deste computador",
        subs: [
          { label: "YouTube", href: "/midia#youtube" },
          { label: "Página da web", href: "/midia#web", keywords: "site navegador" },
          { label: "Arquivos", href: "/midia#arquivos", keywords: "video foto musica upload" },
        ],
      },
      { href: "/capturas", label: "Capturas", icon: Camera, desc: "Fotos da tela, guardadas neste aparelho", keywords: "screenshot foto tela print" },
    ],
  },
  {
    id: "automacao",
    label: "Automação",
    items: [
      { href: "/cenas", label: "Cenas", icon: Clapperboard, desc: "Rotinas prontas: cinema, jogo, visita", keywords: "modo cinema futebol rotina" },
      { href: "/agenda", label: "Agenda", icon: CalendarClock, desc: "A semana com tudo que roda sozinho", keywords: "horario calendario semana agendamento" },
      {
        href: "/automacoes", label: "Automações", icon: Workflow, desc: "Sequências de comandos e agendamentos",
        subs: [
          { label: "Suas automações", href: "/automacoes#lista", keywords: "macro" },
          { label: "Agendamentos", href: "/automacoes#agendamentos", keywords: "horario timer" },
        ],
      },
      { href: "/piloto", label: "Piloto automático", short: "Piloto", icon: Bot, desc: "A IA navega nos menus da TV por você", keywords: "ia inteligencia configurar ajustar menu" },
      { href: "/mensagens", label: "Mensagens na tela", short: "Mensagens", icon: MessageSquareText, desc: "Avisos e alertas por cima da imagem", keywords: "toast alerta aviso" },
      { href: "/visual", label: "Visual da TV", icon: Palette, desc: "Tela inicial própria com tema e papel de parede", keywords: "tema papel de parede home" },
    ],
  },
  {
    id: "sistema",
    label: "Sistema",
    items: [
      { href: "/estatisticas", label: "Estatísticas", icon: BarChart3, desc: "Tempo de uso, apps mais vistos e horários", keywords: "uso graficos relatorio" },
      { href: "/relatorio", label: "Relatório", icon: FileText, desc: "Compara períodos e exporta planilha", keywords: "csv exportar comparar semana mes" },
      { href: "/limite", label: "Limite de uso", icon: Hourglass, desc: "Meta por dia, aviso e desligamento", keywords: "meta crianca tempo de tela" },
      { href: "/diagnostico", label: "Diagnóstico", icon: Stethoscope, desc: "Onde a ligação com a TV parou", keywords: "erro offline teste conexao lento" },
      { href: "/acesso-remoto", label: "Acesso remoto", icon: Globe2, desc: "Controlar de fora de casa pela Vercel", keywords: "vercel ponte tunel internet" },
      {
        href: "/sistema", label: "Sistema", icon: Settings2, desc: "Conexão, informações, console e registro",
        subs: [
          { label: "Conexão", href: "/sistema#conexao", keywords: "ip mac parear" },
          { label: "Informações", href: "/sistema#info", keywords: "firmware modelo" },
          { label: "Console SSAP", href: "/sistema#console", keywords: "comando api" },
          { label: "Registro", href: "/sistema#log", keywords: "log eventos" },
        ],
      },
    ],
  },
];

export const ALL_ITEMS = NAV.flatMap((g) => g.items);
