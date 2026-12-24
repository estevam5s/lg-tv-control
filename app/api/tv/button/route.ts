import { api, body } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

export const POST = api(async (req) => {
  const { name } = await body<{ name: string }>(req);
  await tv.button(String(name).toUpperCase());
  return { ok: true };
});
