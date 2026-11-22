import { connection } from "next/server";
import { api, body } from "@/lib/api";
import { deleteMacro, listMacros, saveMacro, type Macro } from "@/lib/tv/automation";
import { TvError } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  return listMacros();
});

export const POST = api(async (req) => {
  const m = await body<Macro>(req);
  if (!m.name?.trim()) throw new TvError("Dê um nome à automação", 400);
  if (!Array.isArray(m.steps) || m.steps.length === 0) throw new TvError("Adicione pelo menos um passo", 400);
  return saveMacro({ ...m, name: m.name.trim().slice(0, 60) });
});

export const DELETE = api(async (req) => {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) throw new TvError("id obrigatório", 400);
  deleteMacro(id);
  return { ok: true };
});
