import { connection } from "next/server";
import { api } from "@/lib/api";
import { pilotFrame } from "@/lib/tv/autopilot";
import { TvError } from "@/lib/tv/connection";

export const GET = api(async (req) => {
  await connection();
  const f = pilotFrame(Number(req.nextUrl.searchParams.get("n")));
  if (!f) throw new TvError("Quadro não encontrado", 404);
  return new Response(new Uint8Array(f), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "private, max-age=3600" } });
});
