import { api, body } from "@/lib/api";
import { tv, TvError } from "@/lib/tv/connection";

// Envia qualquer comando SSAP para a TV (usado pela UI e pelo console avançado).
export const POST = api(async (req) => {
  const { uri, payload } = await body<{ uri?: string; payload?: unknown }>(req);
  if (!uri || !/^ssap:\/\/[\w./-]+$/.test(uri)) throw new TvError("URI inválida (use ssap://...)", 400);
  const started = Date.now();
  const result = await tv.request(uri, payload);
  return { result, ms: Date.now() - started };
});
