import { api, body } from "@/lib/api";
import { tv, TvError } from "@/lib/tv/connection";

export const POST = api(async (req) => {
  const { action } = await body<{ action: string }>(req);
  switch (action) {
    case "on":
      return { targets: await tv.powerOn() };
    case "off":
      await tv.powerOff();
      return { ok: true };
    case "screenOff":
      await tv.screen(false);
      return { ok: true };
    case "screenOn":
      await tv.screen(true);
      return { ok: true };
    default:
      throw new TvError("Ação inválida", 400);
  }
});
