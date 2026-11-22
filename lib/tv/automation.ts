import { randomUUID } from "node:crypto";
import { tv, TvError } from "./connection";
import { readJson, writeJson } from "./store";

export type Step =
  | { kind: "request"; uri: string; payload?: Record<string, unknown>; label?: string }
  | { kind: "button"; name: string }
  | { kind: "wait"; ms: number }
  | { kind: "power"; action: "on" | "off" | "screenOff" | "screenOn" }
  | { kind: "text"; text: string; enter?: boolean };

export type Macro = { id: string; name: string; icon?: string; steps: Step[] };

export type Schedule = {
  id: string;
  macroId: string;
  time: string; // HH:MM
  days: number[]; // 0 = domingo
  enabled: boolean;
  lastRun?: string;
};

const DEFAULT_MACROS: Macro[] = [
  {
    id: "cinema",
    name: "Modo cinema",
    icon: "clapperboard",
    steps: [
      { kind: "request", uri: "ssap://audio/setVolume", payload: { volume: 22 }, label: "Volume 22" },
      { kind: "request", uri: "ssap://system.launcher/launch", payload: { id: "netflix" }, label: "Abrir Netflix" },
    ],
  },
  {
    id: "noite",
    name: "Boa noite",
    icon: "moon",
    steps: [
      { kind: "request", uri: "ssap://system.notifications/createToast", payload: { message: "Desligando em 10 segundos" }, label: "Aviso" },
      { kind: "wait", ms: 10000 },
      { kind: "power", action: "off" },
    ],
  },
  {
    id: "pc",
    name: "Usar o computador",
    icon: "monitor",
    steps: [{ kind: "request", uri: "ssap://tv/switchInput", payload: { inputId: "HDMI_1" }, label: "Ir para HDMI 1" }],
  },
];

export function listMacros(): Macro[] {
  return readJson<Macro[]>("macros.json", DEFAULT_MACROS);
}

export function saveMacro(m: Omit<Macro, "id"> & { id?: string }): Macro {
  const all = listMacros();
  const macro: Macro = { ...m, id: m.id || randomUUID().slice(0, 8) };
  const i = all.findIndex((x) => x.id === macro.id);
  if (i >= 0) all[i] = macro;
  else all.push(macro);
  writeJson("macros.json", all);
  return macro;
}

export function deleteMacro(id: string) {
  writeJson("macros.json", listMacros().filter((m) => m.id !== id));
  writeJson("schedules.json", listSchedules().filter((s) => s.macroId !== id));
}

export async function runStep(step: Step) {
  switch (step.kind) {
    case "request":
      return tv.request(step.uri, step.payload);
    case "button":
      return tv.button(step.name);
    case "wait":
      return new Promise((r) => setTimeout(r, Math.min(step.ms, 10 * 60000)));
    case "power":
      if (step.action === "on") {
        await tv.powerOn();
        // espera a TV subir antes dos próximos passos
        for (let i = 0; i < 15; i++) {
          if (tv.state.status === "connected") break;
          await new Promise((r) => setTimeout(r, 2000));
        }
        return;
      }
      if (step.action === "off") return tv.powerOff();
      return tv.screen(step.action === "screenOn");
    case "text":
      await tv.request("ssap://com.webos.service.ime/insertText", { text: step.text, replace: 0 });
      if (step.enter) await tv.request("ssap://com.webos.service.ime/sendEnterKey");
      return;
  }
}

// compartilhado entre o agendador (instrumentation) e as rotas, que são empacotados separadamente
const running: Set<string> = ((globalThis as unknown as { __lgtvRunning?: Set<string> }).__lgtvRunning ??= new Set<string>());

export async function runMacro(id: string) {
  const macro = listMacros().find((m) => m.id === id);
  if (!macro) throw new TvError("Automação não encontrada", 404);
  if (running.has(id)) throw new TvError("Essa automação já está rodando", 409);
  running.add(id);
  tv.log("info", `Automação "${macro.name}" iniciada`);
  try {
    for (const [i, step] of macro.steps.entries()) {
      try {
        await runStep(step);
      } catch (e) {
        throw new TvError(`Passo ${i + 1} falhou: ${(e as Error).message}`);
      }
    }
    tv.log("info", `Automação "${macro.name}" concluída`);
  } catch (e) {
    tv.log("error", `Automação "${macro.name}": ${(e as Error).message}`);
    throw e;
  } finally {
    running.delete(id);
  }
}

export function listSchedules(): Schedule[] {
  return readJson<Schedule[]>("schedules.json", []);
}

export function saveSchedule(s: Omit<Schedule, "id"> & { id?: string }) {
  if (!/^\d{2}:\d{2}$/.test(s.time)) throw new TvError("Horário inválido", 400);
  const all = listSchedules();
  const sched: Schedule = { ...s, id: s.id || randomUUID().slice(0, 8) };
  const i = all.findIndex((x) => x.id === sched.id);
  if (i >= 0) all[i] = { ...all[i], ...sched };
  else all.push(sched);
  writeJson("schedules.json", all);
  return sched;
}

export function deleteSchedule(id: string) {
  writeJson("schedules.json", listSchedules().filter((s) => s.id !== id));
}

/** Verifica os agendamentos a cada 20s; roda cada um no máximo uma vez por minuto agendado. */
export function startScheduler() {
  const g = globalThis as unknown as { __lgtvScheduler?: NodeJS.Timeout };
  if (g.__lgtvScheduler) return;
  g.__lgtvScheduler = setInterval(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const stamp = `${now.toISOString().slice(0, 10)} ${hhmm}`;
    const all = listSchedules();
    let changed = false;
    for (const s of all) {
      if (!s.enabled || s.time !== hhmm || !s.days.includes(now.getDay()) || s.lastRun === stamp) continue;
      s.lastRun = stamp;
      changed = true;
      runMacro(s.macroId).catch(() => {});
    }
    if (changed) writeJson("schedules.json", all);
  }, 20000);
}
