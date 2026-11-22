import { NextRequest, NextResponse } from "next/server";
import { tv } from "@/lib/tv/connection";
import { runMacro } from "@/lib/tv/automation";
import { getHome } from "@/lib/tv/home";

// Chamado pela tela da TV (sem cookie): autenticado pela chave da tela inicial.
export async function POST(req: NextRequest) {
  if (req.nextUrl.searchParams.get("k") !== getHome().key) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const { kind, id } = (await req.json().catch(() => ({}))) as { kind?: string; id?: string };
  if (!id) return NextResponse.json({ error: "id obrigatório" }, { status: 400 });
  try {
    if (kind === "app") await tv.request("ssap://system.launcher/launch", { id });
    else if (kind === "input") await tv.request("ssap://tv/switchInput", { inputId: id });
    else if (kind === "macro") runMacro(id).catch(() => {});
    else return NextResponse.json({ error: "Tipo inválido" }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
