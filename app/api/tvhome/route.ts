import { connection } from "next/server";
import { api, body } from "@/lib/api";
import { getHome, saveHome, THEMES, type HomeSettings } from "@/lib/tv/home";

export const GET = api(async () => {
  await connection();
  const { key: _key, ...s } = getHome();
  return { settings: s, themes: Object.entries(THEMES).map(([id, t]) => ({ id, ...t })) };
});

export const PUT = api(async (req) => {
  const patch = await body<Partial<HomeSettings>>(req);
  const { key: _key, ...s } = saveHome(patch);
  return s;
});
