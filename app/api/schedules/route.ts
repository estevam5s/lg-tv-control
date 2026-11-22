import { connection } from "next/server";
import { api, body } from "@/lib/api";
import { deleteSchedule, listSchedules, saveSchedule, type Schedule } from "@/lib/tv/automation";
import { TvError } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  return listSchedules();
});

export const POST = api(async (req) => {
  const s = await body<Schedule>(req);
  if (!s.macroId) throw new TvError("Escolha a automação", 400);
  if (!Array.isArray(s.days) || s.days.length === 0) throw new TvError("Escolha pelo menos um dia", 400);
  return saveSchedule({ ...s, enabled: s.enabled !== false });
});

export const DELETE = api(async (req) => {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new TvError("id obrigatório", 400);
  deleteSchedule(id);
  return { ok: true };
});
