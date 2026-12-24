import { connection } from "next/server";
import { api, body } from "@/lib/api";
import { getConfig, saveConfig } from "@/lib/tv/store";
import { tv, TvError } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  const { clientKey, ...rest } = getConfig();
  return { ...rest, paired: Boolean(clientKey) };
});

export const PUT = api(async (req) => {
  const b = await body<{ ip?: string; mac?: string; name?: string; forgetPairing?: boolean }>(req);
  const patch: Record<string, string | undefined> = {};
  if (b.ip !== undefined) {
    if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(b.ip)) throw new TvError("IP inválido", 400);
    patch.ip = b.ip;
  }
  if (b.mac !== undefined) {
    if (!/^([0-9a-f]{1,2}[:-]){5}[0-9a-f]{1,2}$/i.test(b.mac)) throw new TvError("MAC inválido", 400);
    patch.mac = b.mac.toLowerCase();
  }
  if (b.name !== undefined) patch.name = b.name.slice(0, 60);
  if (b.forgetPairing) patch.clientKey = undefined;
  const cfg = saveConfig(patch);
  if (patch.ip || b.forgetPairing) tv.reconnect().catch(() => {});
  return { ip: cfg.ip, mac: cfg.mac, name: cfg.name, paired: Boolean(cfg.clientKey) };
});
