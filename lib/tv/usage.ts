import { tv, type TvState } from "./connection";
import { readJson, writeJson } from "./store";

/** Uma sessão = um app em primeiro plano com a TV ligada, do início ao fim. */
export type Session = { app: string; start: number; end: number };

const FILE = "usage.json";
const KEEP_MS = 90 * 24 * 3600_000;

// instrumentation e rotas são empacotados separadamente: o estado mora no globalThis para ser um só
type UsageState = { sessions: Session[]; open: { app: string; start: number } | null; lastSave: number; started: boolean };
const g = globalThis as unknown as { __lgtvUsage?: UsageState };
const U: UsageState = (g.__lgtvUsage ??= { sessions: [], open: null, lastSave: 0, started: false });

function persist(force = false) {
  if (!force && Date.now() - U.lastSave < 30_000) return;
  U.lastSave = Date.now();
  const cutoff = Date.now() - KEEP_MS;
  U.sessions = U.sessions.filter((s) => s.end > cutoff);
  writeJson(FILE, U.sessions);
}

function close(at = Date.now()) {
  if (!U.open) return;
  if (at - U.open.start > 5000) U.sessions.push({ app: U.open.app, start: U.open.start, end: at });
  U.open = null;
  persist(true);
}

function onState(s: TvState) {
  const app = s.status === "connected" ? s.foregroundApp?.appId : undefined;
  if (U.open && U.open.app === app) return;
  close();
  if (app) U.open = { app, start: Date.now() };
}

/** Começa a registrar o uso (uma vez por processo). */
export function startUsageTracking() {
  if (U.started) return;
  U.started = true;
  U.sessions = readJson<Session[]>(FILE, []);
  tv.on("state", onState);
  onState(tv.state);
  // grava a sessão aberta de tempos em tempos para não perder tudo se o processo cair
  setInterval(() => {
    if (!U.open) return;
    const now = Date.now();
    U.sessions.push({ app: U.open.app, start: U.open.start, end: now });
    U.open = { app: U.open.app, start: now };
    persist(true);
  }, 5 * 60_000);
}

export function allSessions(): Session[] {
  const now = Date.now();
  return U.open ? [...U.sessions, { app: U.open.app, start: U.open.start, end: now }] : [...U.sessions];
}

const dayKey = (t: number) => {
  const d = new Date(t);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Divide uma sessão nos dias/horas que ela atravessa. */
function* slices(s: Session) {
  let t = s.start;
  while (t < s.end) {
    const d = new Date(t);
    const nextHour = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours() + 1).getTime();
    const end = Math.min(nextHour, s.end);
    yield { day: dayKey(t), hour: d.getHours(), ms: end - t };
    t = end;
  }
}

export function stats(days: number) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const from = startOfToday - (days - 1) * 24 * 3600_000;
  const list = allSessions().filter((s) => s.end > from).map((s) => ({ ...s, start: Math.max(s.start, from) }));

  const perDay = new Map<string, number>();
  for (let i = 0; i < days; i++) perDay.set(dayKey(from + i * 24 * 3600_000 + 3600_000), 0);
  const perHour = new Array(24).fill(0) as number[];
  const perApp = new Map<string, { ms: number; count: number }>();

  for (const s of list) {
    const a = perApp.get(s.app) ?? { ms: 0, count: 0 };
    a.ms += s.end - s.start;
    a.count += 1;
    perApp.set(s.app, a);
    for (const sl of slices(s)) {
      if (perDay.has(sl.day)) perDay.set(sl.day, perDay.get(sl.day)! + sl.ms);
      perHour[sl.hour] += sl.ms;
    }
  }

  const today = allSessions().filter((s) => s.end > startOfToday).map((s) => ({ ...s, start: Math.max(s.start, startOfToday) }));
  const total = [...perDay.values()].reduce((a, b) => a + b, 0);
  return {
    days,
    totalMs: total,
    todayMs: perDay.get(dayKey(Date.now())) ?? 0,
    avgPerDayMs: total / days,
    sessions: list.length,
    perDay: [...perDay.entries()].map(([day, ms]) => ({ day, ms })),
    perHour: perHour.map((ms, hour) => ({ hour, ms })),
    perApp: [...perApp.entries()].map(([app, v]) => ({ app, ...v })).sort((a, b) => b.ms - a.ms),
    today,
    trackingSince: U.sessions[0]?.start ?? U.open?.start ?? Date.now(),
  };
}
