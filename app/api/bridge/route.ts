import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, isAuthorized } from "@/lib/auth";
import { BRIDGE_HEADER, isRemote } from "@/lib/bridge";
import { bridgeEndpoint } from "@/lib/bridge-resolve";

// Estado da ponte: no site da Vercel diz se o computador de casa está alcançável.
export async function GET(req: NextRequest) {
  if (!isRemote()) return NextResponse.json({ mode: "local" });
  if (!isAuthorized(req.cookies.get(AUTH_COOKIE)?.value)) return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  const ep = await bridgeEndpoint(true);
  if (!ep) return NextResponse.json({ mode: "remote", online: false });
  const started = Date.now();
  try {
    const r = await fetch(new URL("/api/tv/status", ep.url), {
      headers: { [BRIDGE_HEADER]: process.env.BRIDGE_SECRET ?? "" },
      signal: AbortSignal.timeout(6000),
      cache: "no-store",
    });
    return NextResponse.json({ mode: "remote", online: r.ok, latencyMs: Date.now() - started, publishedAt: ep.at });
  } catch {
    return NextResponse.json({ mode: "remote", online: false, publishedAt: ep.at });
  }
}
