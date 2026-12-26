import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, authEnabled, checkPin, isAuthorized, sessionToken } from "@/lib/auth";

const attempts = new Map<string, { n: number; until: number }>();
const BLOQUEIO = 15 * 60_000;
// Erros de todo mundo juntos: trocar de IP a cada tentativa não serve para adivinhar o código.
let geral = { n: 0, desde: 0 };

export async function GET(req: NextRequest) {
  return NextResponse.json({ required: authEnabled(), ok: isAuthorized(req.cookies.get(AUTH_COOKIE)?.value) });
}

export async function POST(req: NextRequest) {
  if (!authEnabled()) return NextResponse.json({ ok: true });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const a = attempts.get(ip) ?? { n: 0, until: 0 };
  if (Date.now() - geral.desde > BLOQUEIO) geral = { n: 0, desde: Date.now() };
  if (a.until > Date.now() || geral.n >= 40) {
    return NextResponse.json({ error: "Muitas tentativas. Espere 15 minutos." }, { status: 429 });
  }
  const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
  if (typeof pin !== "string" || pin.length > 64 || !checkPin(pin)) {
    a.n += 1;
    geral.n += 1;
    if (attempts.size > 5000) attempts.clear();
    if (a.n >= 5) { a.until = Date.now() + BLOQUEIO; a.n = 0; }
    attempts.set(ip, a);
    return NextResponse.json({ error: "PIN incorreto" }, { status: 401 });
  }
  attempts.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, sessionToken(), { httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", path: "/", maxAge: 60 * 60 * 24 * 180 });
  return res;
}
