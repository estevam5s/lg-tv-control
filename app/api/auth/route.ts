import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, authEnabled, checkPin, isAuthorized, sessionToken } from "@/lib/auth";

const attempts = new Map<string, { n: number; until: number }>();

export async function GET(req: NextRequest) {
  return NextResponse.json({ required: authEnabled(), ok: isAuthorized(req.cookies.get(AUTH_COOKIE)?.value) });
}

export async function POST(req: NextRequest) {
  if (!authEnabled()) return NextResponse.json({ ok: true });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  const a = attempts.get(ip) ?? { n: 0, until: 0 };
  if (a.until > Date.now()) {
    return NextResponse.json({ error: "Muitas tentativas. Espere um minuto." }, { status: 429 });
  }
  const { pin } = (await req.json().catch(() => ({}))) as { pin?: string };
  if (!pin || !checkPin(pin)) {
    a.n += 1;
    if (a.n >= 5) { a.until = Date.now() + 60000; a.n = 0; }
    attempts.set(ip, a);
    return NextResponse.json({ error: "PIN incorreto" }, { status: 401 });
  }
  attempts.delete(ip);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(AUTH_COOKIE, sessionToken(), { httpOnly: true, sameSite: "lax", secure: req.nextUrl.protocol === "https:", path: "/", maxAge: 60 * 60 * 24 * 180 });
  return res;
}
