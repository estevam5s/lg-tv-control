import fs from "node:fs";
import path from "node:path";
import { Readable } from "node:stream";
import { NextRequest } from "next/server";
import { api } from "@/lib/api";
import { listMedia, MEDIA_DIR, removeMedia } from "@/lib/tv/media";

// Sem PIN de propósito: quem baixa o arquivo é a TV, que não tem o cookie.
// O id é aleatório e só existe enquanto o arquivo estiver na biblioteca.
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const item = listMedia().find((m) => m.id === id);
  if (!item) return new Response("Não encontrado", { status: 404 });
  const file = path.join(MEDIA_DIR, item.file);
  const size = fs.statSync(file).size;
  const range = req.headers.get("range");
  const base = {
    "Content-Type": item.mime,
    "Accept-Ranges": "bytes",
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(item.name)}`,
  };
  const m = range && /bytes=(\d*)-(\d*)/.exec(range);
  if (m) {
    let start = m[1] ? parseInt(m[1], 10) : size - parseInt(m[2], 10);
    let end = m[1] && m[2] ? parseInt(m[2], 10) : size - 1;
    start = Math.max(0, start);
    end = Math.min(end, size - 1);
    if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    const stream = Readable.toWeb(fs.createReadStream(file, { start, end })) as ReadableStream;
    return new Response(stream, {
      status: 206,
      headers: { ...base, "Content-Range": `bytes ${start}-${end}/${size}`, "Content-Length": String(end - start + 1) },
    });
  }
  const stream = Readable.toWeb(fs.createReadStream(file)) as ReadableStream;
  return new Response(stream, { headers: { ...base, "Content-Length": String(size) } });
}

export const DELETE = api(async (_req, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  removeMedia(id);
  return { ok: true };
});
