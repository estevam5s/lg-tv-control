import { api, body } from "@/lib/api";
import { tv, TvError } from "@/lib/tv/connection";

type P = { type: "move" | "click" | "scroll"; dx?: number; dy?: number; drag?: boolean };

export const POST = api(async (req) => {
  const p = await body<P>(req);
  const dx = Math.max(-500, Math.min(500, Number(p.dx) || 0));
  const dy = Math.max(-500, Math.min(500, Number(p.dy) || 0));
  if (p.type === "move") await tv.move(dx, dy, p.drag);
  else if (p.type === "click") await tv.click();
  else if (p.type === "scroll") await tv.scroll(dx, dy);
  else throw new TvError("Tipo inválido", 400);
  return { ok: true };
});
