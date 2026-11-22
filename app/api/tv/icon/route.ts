import { api } from "@/lib/api";
import { getConfig } from "@/lib/tv/store";
import { TvError } from "@/lib/tv/connection";

// Proxy dos ícones dos apps: só busca na própria TV (evita SSRF).
export const GET = api(async (req) => {
  const u = req.nextUrl.searchParams.get("u") ?? "";
  let url: URL;
  try {
    url = new URL(u);
  } catch {
    throw new TvError("URL inválida", 400);
  }
  if (url.hostname !== getConfig().ip || url.protocol !== "http:") throw new TvError("Origem não permitida", 403);
  const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
  if (!r.ok) throw new TvError("Ícone indisponível", 404);
  return new Response(r.body, {
    headers: { "Content-Type": r.headers.get("content-type") ?? "image/png", "Cache-Control": "public, max-age=86400" },
  });
});
