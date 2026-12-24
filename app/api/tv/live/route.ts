import { connection } from "next/server";
import { api } from "@/lib/api";
import { live } from "@/lib/tv/live";
import { TvError } from "@/lib/tv/connection";

// Long-poll de quadros: o cliente pede ?after=<último seq> e recebe o próximo quadro em JPEG.
export const GET = api(async (req) => {
  await connection();
  const after = Number(req.nextUrl.searchParams.get("after") ?? 0) || 0;
  const frame = await live.next(after);
  if (!frame) throw new TvError(live.error ?? "Sem imagem da TV ainda", 503);
  return new Response(new Uint8Array(frame.buf), {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "no-store",
      "X-Frame-Seq": String(frame.seq),
      "X-Frame-Age": String(Date.now() - frame.t),
      "X-Frame-Ms": String(frame.ms),
      "X-Fps": live.fps.toFixed(2),
      "X-Frame-Bytes": String(frame.buf.length),
    },
  });
});
