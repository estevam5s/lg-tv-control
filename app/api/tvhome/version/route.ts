import { NextRequest, NextResponse } from "next/server";
import { getHome } from "@/lib/tv/home";

export async function GET(req: NextRequest) {
  const h = getHome();
  if (req.nextUrl.searchParams.get("k") !== h.key) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  return NextResponse.json({ version: h.version }, { headers: { "Cache-Control": "no-store" } });
}
