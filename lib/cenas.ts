import type { Step } from "@/lib/tv/automation";

export type Ajuste = { volume: number; app: string; entrada: string };
export type Cena = { id: string; nome: string; texto: string; pede: ("volume" | "app" | "entrada")[]; padrao: Partial<Ajuste>; passos: (a: Ajuste) => Step[] };

const vol = (v: number): Step => ({ kind: "request", uri: "ssap://audio/setVolume", payload: { volume: v }, label: `Volume ${v}` });
const abrir = (id: string): Step => ({ kind: "request", uri: "ssap://system.launcher/launch", payload: { id }, label: "Abrir app" });
const aviso = (message: string): Step => ({ kind: "request", uri: "ssap://system.notifications/createToast", payload: { message }, label: "Aviso na tela" });
const espera = (min: number): Step => ({ kind: "wait", ms: min * 60000 });

/** Passos que levam o som de um volume a outro em um tempo. Cada espera cabe no teto de 10 minutos do servidor. */
export function suave(de: number, ate: number, minutos: number): Step[] {
  const n = Math.max(1, Math.min(Math.abs(de - ate), 30, Math.max(4, minutos * 2)));
  return Array.from({ length: n }, (_, i) => [
    vol(Math.round(de + ((ate - de) * (i + 1)) / n)),
    ...(i < n - 1 ? [{ kind: "wait", ms: Math.round((minutos * 60000) / (n - 1)) } as Step] : []),
  ]).flat();
}

export const CENAS: Cena[] = [
  { id: "cinema", nome: "Cinema", texto: "Som no ponto e o app do filme aberto.", pede: ["app", "volume"], padrao: { app: "netflix", volume: 22 }, passos: (a) => [vol(a.volume), abrir(a.app)] },
  { id: "jogo", nome: "Dia de jogo", texto: "TV aberta, som mais alto e aviso para a sala.", pede: ["volume"], padrao: { volume: 28 }, passos: (a) => [abrir("com.webos.app.livetv"), vol(a.volume), aviso("Vai começar o jogo")] },
  { id: "videogame", nome: "Videogame", texto: "Troca para a entrada do console e ajusta o som.", pede: ["entrada", "volume"], padrao: { entrada: "HDMI_2", volume: 25 }, passos: (a) => [{ kind: "request", uri: "ssap://tv/switchInput", payload: { inputId: a.entrada }, label: "Trocar entrada" }, vol(a.volume)] },
  { id: "musica", nome: "Só o som", texto: "Abre o app de música e apaga a imagem.", pede: ["app", "volume"], padrao: { app: "youtube.leanback.v4", volume: 15 }, passos: (a) => [abrir(a.app), vol(a.volume), { kind: "wait", ms: 15000 }, { kind: "power", action: "screenOff" }] },
  { id: "visita", nome: "Visita em casa", texto: "Som baixo, para conversar com a TV ligada.", pede: ["volume"], padrao: { volume: 6 }, passos: (a) => [vol(a.volume)] },
  { id: "bomdia", nome: "Bom dia", texto: "Liga a TV, põe na TV aberta e sobe o som aos poucos.", pede: ["volume"], padrao: { volume: 14 }, passos: (a) => [{ kind: "power", action: "on" }, vol(2), abrir("com.webos.app.livetv"), aviso("Bom dia"), ...suave(2, a.volume, 5)] },
  { id: "jantar", nome: "Chamar para a mesa", texto: "Corta o som, mostra o recado e devolve o som em 15 segundos.", pede: [], padrao: {}, passos: () => [{ kind: "request", uri: "ssap://audio/setMute", payload: { mute: true }, label: "Mudo" }, aviso("O jantar está pronto"), { kind: "wait", ms: 15000 }, { kind: "request", uri: "ssap://audio/setMute", payload: { mute: false }, label: "Tirar do mudo" }] },
  { id: "criancas", nome: "Últimos minutos", texto: "Avisa com 5 minutos, avisa com 1 e desliga.", pede: [], padrao: {}, passos: () => [aviso("A TV desliga em 5 minutos"), espera(4), aviso("Falta 1 minuto"), espera(1), { kind: "power", action: "off" }] },
  { id: "dormir", nome: "Dormir aos poucos", texto: "Baixa o som por 20 minutos e desliga.", pede: ["volume"], padrao: { volume: 12 }, passos: (a) => [...suave(a.volume, 1, 20), espera(1), { kind: "power", action: "off" }] },
];

export function descreve(s: Step): string {
  switch (s.kind) {
    case "wait": return s.ms >= 60000 ? `Esperar ${Math.round(s.ms / 6000) / 10} min` : `Esperar ${Math.round(s.ms / 1000)} s`;
    case "button": return `Botão ${s.name}`;
    case "power": return { on: "Ligar a TV", off: "Desligar a TV", screenOff: "Apagar a imagem", screenOn: "Acender a imagem" }[s.action];
    case "text": return "Digitar texto";
    default: return s.label ?? s.uri.replace("ssap://", "");
  }
}
export const tempoTotal = (p: Step[]) => p.reduce((t, s) => t + (s.kind === "wait" ? s.ms : 0), 0);
