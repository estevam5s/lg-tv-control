import { api, body } from "@/lib/api";
import { runMacro } from "@/lib/tv/automation";

export const POST = api(async (req) => {
  const { id } = await body<{ id: string }>(req);
  await runMacro(id);
  return { ok: true };
});
