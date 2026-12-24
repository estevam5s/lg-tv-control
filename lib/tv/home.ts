import { randomBytes } from "node:crypto";
import { readJson, writeJson, getConfig } from "./store";
import { lanAddressFor } from "./media";
import { tv } from "./connection";

export const THEMES = {
  grafite: { name: "Grafite", bg: "#0e0f12", panel: "#191b20", fg: "#ecebe8", muted: "#8b8f98", accent: "#f2b33d", accentFg: "#1a1203" },
  oceano: { name: "Oceano", bg: "#08151d", panel: "#10232e", fg: "#e6f1f4", muted: "#86a3ad", accent: "#4fc3d4", accentFg: "#04151a" },
  floresta: { name: "Floresta", bg: "#0d1611", panel: "#16241c", fg: "#e7efe8", muted: "#8aa293", accent: "#8fd694", accentFg: "#0a1a0d" },
  areia: { name: "Areia", bg: "#ece5d8", panel: "#f7f2e9", fg: "#201c17", muted: "#7a6f60", accent: "#b4572e", accentFg: "#ffffff" },
  cinema: { name: "Cinema", bg: "#050505", panel: "#141414", fg: "#f2f2f2", muted: "#7d7d7d", accent: "#e23b2e", accentFg: "#ffffff" },
} as const;
export type ThemeId = keyof typeof THEMES;

export type HomeSettings = {
  key: string;
  theme: ThemeId;
  title: string;
  note: string;
  wallpaper: string | null; // id da mídia (imagem) da biblioteca
  favorites: string[]; // ids de apps, na ordem; vazio = automático
  showInputs: boolean;
  showMacros: boolean;
  ambientMinutes: number; // 0 = nunca entra no modo relógio
  autoOpen: boolean; // abrir sozinho quando a TV ligar
  version: number;
};

const DEFAULT: Omit<HomeSettings, "key"> = {
  theme: "grafite",
  title: "Sala",
  note: "",
  wallpaper: null,
  favorites: [],
  showInputs: true,
  showMacros: true,
  ambientMinutes: 3,
  autoOpen: false,
  version: 1,
};

export function getHome(): HomeSettings {
  const s = readJson<Partial<HomeSettings>>("tvhome.json", {});
  if (!s.key) {
    const created = { ...DEFAULT, ...s, key: randomBytes(16).toString("hex") };
    writeJson("tvhome.json", created);
    return created as HomeSettings;
  }
  return { ...DEFAULT, ...s } as HomeSettings;
}

export function saveHome(patch: Partial<Omit<HomeSettings, "key" | "version">>) {
  const cur = getHome();
  const next: HomeSettings = { ...cur, ...patch, key: cur.key, version: cur.version + 1 };
  if (!(next.theme in THEMES)) next.theme = "grafite";
  next.title = String(next.title ?? "").slice(0, 40);
  next.note = String(next.note ?? "").slice(0, 160);
  next.ambientMinutes = Math.max(0, Math.min(60, Number(next.ambientMinutes) || 0));
  next.favorites = Array.isArray(next.favorites) ? next.favorites.map(String).slice(0, 24) : [];
  writeJson("tvhome.json", next);
  return next;
}

export function homeUrl(port: string) {
  const { key } = getHome();
  return `http://${lanAddressFor(getConfig().ip)}:${port}/tv?k=${key}`;
}

export async function openHomeOnTv(port: string) {
  await tv.request("ssap://system.launcher/open", { target: homeUrl(port) });
  tv.log("info", "Tela inicial personalizada aberta na TV");
}

/** Abre a tela personalizada quando a TV volta a ligar (não em reconexões curtas de rede). */
export function startHomeAutoOpen(port: string) {
  const g = globalThis as unknown as { __lgtvHomeAuto?: boolean };
  if (g.__lgtvHomeAuto) return;
  g.__lgtvHomeAuto = true;
  let offSince = tv.state.status === "connected" ? 0 : Date.now();
  let prev = tv.state.status;
  tv.on("state", (s: { status: string }) => {
    if (s.status === prev) return;
    if (s.status === "disconnected" && prev === "connected") offSince = Date.now();
    if (s.status === "connected" && prev !== "connected") {
      const wasOffLong = offSince > 0 && Date.now() - offSince > 60000;
      if (wasOffLong && getHome().autoOpen) {
        setTimeout(() => openHomeOnTv(port).catch((e) => tv.log("warn", `Tela inicial: ${e.message}`)), 4000);
      }
      offSince = 0;
    }
    prev = s.status as typeof prev;
  });
}
