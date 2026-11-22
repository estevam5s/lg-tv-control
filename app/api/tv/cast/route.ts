import { api, body } from "@/lib/api";
import { tv, TvError } from "@/lib/tv/connection";
import { getConfig } from "@/lib/tv/store";
import { lanAddressFor, listMedia } from "@/lib/tv/media";

function youtubeId(input: string) {
  const m = /(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/.exec(input);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(input) ? input : null;
}

type Cast =
  | { kind: "youtube"; url: string }
  | { kind: "url"; url: string }
  | { kind: "media"; id: string; mode?: "player" | "browser" };

export const POST = api(async (req) => {
  const c = await body<Cast>(req);

  if (c.kind === "youtube") {
    const id = youtubeId(c.url.trim());
    if (!id) throw new TvError("Link do YouTube não reconhecido", 400);
    await tv.request("ssap://system.launcher/launch", {
      id: "youtube.leanback.v4",
      params: { contentTarget: `https://www.youtube.com/tv?v=${id}` },
    });
    return { ok: true, id };
  }

  if (c.kind === "url") {
    let u: URL;
    try {
      u = new URL(c.url.trim());
    } catch {
      throw new TvError("URL inválida", 400);
    }
    if (!/^https?:$/.test(u.protocol)) throw new TvError("Só http/https", 400);
    await tv.request("ssap://system.launcher/open", { target: u.toString() });
    return { ok: true };
  }

  if (c.kind === "media") {
    const item = listMedia().find((m) => m.id === c.id);
    if (!item) throw new TvError("Arquivo não encontrado", 404);
    const host = lanAddressFor(getConfig().ip);
    const port = req.nextUrl.port || process.env.PORT || "4747";
    const target = `http://${host}:${port}/api/media/${item.id}`;
    if (c.mode === "browser") {
      await tv.request("ssap://system.launcher/open", { target });
    } else {
      try {
        await tv.request("ssap://media.viewer/open", { target, title: item.name, mimeType: item.mime, loop: false });
      } catch {
        // alguns firmwares não têm o media.viewer; o navegador da TV toca vídeo e mostra imagem
        await tv.request("ssap://system.launcher/open", { target });
      }
    }
    return { ok: true, target };
  }

  throw new TvError("Tipo inválido", 400);
});
