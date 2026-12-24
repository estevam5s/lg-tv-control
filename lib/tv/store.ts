import fs from "node:fs";
import path from "node:path";
import os from "node:os";

export const DATA_DIR = path.join(process.cwd(), "data");
try {
  fs.mkdirSync(DATA_DIR, { recursive: true });
} catch {
  // na Vercel o disco é somente leitura; lá estes dados nunca são usados (tudo passa pela ponte)
}

export function readJson<T>(name: string, fallback: T): T {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), "utf8")) as T;
  } catch {
    return fallback;
  }
}

export function writeJson(name: string, value: unknown) {
  const file = path.join(DATA_DIR, name);
  const tmp = file + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(value, null, 2), { mode: 0o600 });
  fs.renameSync(tmp, file);
}

export type TvConfig = {
  ip: string;
  mac: string;
  name: string;
  clientKey?: string;
};

const DEFAULT: TvConfig = { ip: "192.168.1.114", mac: "a8:23:fe:68:eb:63", name: "TV LG" };

export function getConfig(): TvConfig {
  const cfg = readJson<Partial<TvConfig>>("config.json", {});
  const merged: TvConfig = { ...DEFAULT, ...cfg };
  if (!merged.clientKey) {
    // reaproveita o pareamento feito pelo script ~/.config/lgtv
    const legacy = readLegacyKey();
    if (legacy && legacy.ip === merged.ip) {
      merged.clientKey = legacy.key;
      writeJson("config.json", merged);
    }
  }
  return merged;
}

export function saveConfig(patch: Partial<TvConfig>) {
  const next = { ...getConfig(), ...patch };
  writeJson("config.json", next);
  return next;
}

function readLegacyKey(): { ip: string; key: string } | null {
  try {
    return JSON.parse(fs.readFileSync(path.join(os.homedir(), ".config/lgtv/client-key.json"), "utf8"));
  } catch {
    return null;
  }
}
