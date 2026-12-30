export const duracao = (ms: number) => {
  const m = Math.round(ms / 60000);
  if (m < 60) return `${m} min`;
  return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`;
};
export const DIAS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export const horaDe = (t: number) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });

/** Que horas serão daqui a tantos minutos. */
export const daqui = (min: number) => horaDe(Date.now() + min * 60000);

export type Horario = { id: string; macroId: string; time: string; days: number[]; enabled: boolean; lastRun?: string };
export type Uso = {
  days: number; totalMs: number; todayMs: number; avgPerDayMs: number; sessions: number;
  perDay: { day: string; ms: number }[]; perHour: { hour: number; ms: number }[];
  perApp: { app: string; ms: number; count: number }[]; today: { app: string; start: number; end: number }[]; trackingSince: number;
};

/** Próximas vezes em que os agendamentos ligados vão rodar, da mais perto para a mais longe. */
export function proximas(lista: Horario[], agora: Date, quantas = 6) {
  const saida: { h: Horario; quando: Date }[] = [];
  for (const h of lista) {
    if (!h.enabled) continue;
    const [hh, mm] = h.time.split(":").map(Number);
    for (let d = 0; d <= 7; d++) {
      const q = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + d, hh, mm);
      if (q > agora && h.days.includes(q.getDay())) saida.push({ h, quando: q });
    }
  }
  return saida.sort((a, b) => +a.quando - +b.quando).slice(0, quantas);
}
