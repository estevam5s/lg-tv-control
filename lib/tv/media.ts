import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { randomBytes } from "node:crypto";
import { DATA_DIR, readJson, writeJson } from "./store";

export const MEDIA_DIR = path.join(DATA_DIR, "media");
try {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
} catch {}

export type MediaItem = { id: string; name: string; mime: string; size: number; file: string; createdAt: number };

export function listMedia(): MediaItem[] {
  return readJson<MediaItem[]>("media.json", []).filter((m) => fs.existsSync(path.join(MEDIA_DIR, m.file)));
}

export async function addMedia(file: File): Promise<MediaItem> {
  const id = randomBytes(12).toString("hex");
  const ext = path.extname(file.name).replace(/[^.\w]/g, "").slice(0, 8);
  const item: MediaItem = {
    id,
    name: file.name.slice(0, 200),
    mime: file.type || "application/octet-stream",
    size: file.size,
    file: id + ext,
    createdAt: Date.now(),
  };
  const out = fs.createWriteStream(path.join(MEDIA_DIR, item.file));
  const reader = file.stream().getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!out.write(value)) await new Promise<void>((r) => out.once("drain", () => r()));
  }
  await new Promise<void>((res, rej) => out.end((e?: Error | null) => (e ? rej(e) : res())));
  writeJson("media.json", [...listMedia(), item]);
  return item;
}

export function removeMedia(id: string) {
  const all = listMedia();
  const item = all.find((m) => m.id === id);
  if (item) fs.rmSync(path.join(MEDIA_DIR, item.file), { force: true });
  writeJson("media.json", all.filter((m) => m.id !== id));
}

/** IP deste computador na mesma sub-rede da TV, para a TV conseguir baixar o arquivo. */
export function lanAddressFor(tvIp: string) {
  const prefix = tvIp.split(".").slice(0, 3).join(".");
  let fallback: string | undefined;
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family !== "IPv4" || ni.internal) continue;
      if (ni.address.startsWith(prefix + ".")) return ni.address;
      fallback ??= ni.address;
    }
  }
  return fallback ?? "127.0.0.1";
}
