import { connection } from "next/server";
import { api } from "@/lib/api";
import { tv, TvError } from "@/lib/tv/connection";

// Captura da tela da TV. Conteúdo protegido (Netflix, HDMI com HDCP) costuma sair preto.
export const GET = api(async () => {
  await connection();
  const r = await tv.request<{ imageUri?: string }>("ssap://tv/executeOneShot", { path: "/tmp/capture.jpg", method: "DISPLAY", format: "JPG" }, 10000);
  if (!r.imageUri) throw new TvError("A TV não devolveu a imagem");
  const img = await fetch(r.imageUri, { signal: AbortSignal.timeout(8000) });
  if (!img.ok) throw new TvError("Não foi possível baixar a captura");
  return new Response(img.body, { headers: { "Content-Type": "image/jpeg", "Cache-Control": "no-store" } });
});
