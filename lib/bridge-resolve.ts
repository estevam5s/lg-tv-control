import { get } from "@vercel/blob";
import { BRIDGE_PATH, openEndpoint } from "./bridge";

let cache: { url: string; at: number; checked: number } | null = null;

/** Endereço atual da ponte de casa (lido do Blob privado, guardado por 15 s). */
export async function bridgeEndpoint(force = false): Promise<{ url: string; at: number } | null> {
  if (!force && cache && Date.now() - cache.checked < 15000) return cache;
  try {
    const r = await get(BRIDGE_PATH, { access: "private", useCache: false });
    if (!r) return (cache = null);
    const text = await new Response(r.stream).text();
    const ep = openEndpoint(text);
    cache = { ...ep, checked: Date.now() };
    return cache;
  } catch {
    return null;
  }
}

export function forgetBridge() {
  cache = null;
}
