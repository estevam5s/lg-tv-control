import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, authEnabled, isAuthorized } from "@/lib/auth";
import { BRIDGE_HEADER, cameThroughTunnel, hasBridgeSecret, isRemote } from "@/lib/bridge";
import { LEGAL_LINKS } from "@/lib/legal-links";
import { bridgeEndpoint, forgetBridge } from "@/lib/bridge-resolve";

// Dois papéis:
// - na Vercel (BRIDGE_MODE=remote): exige o código de acesso e repassa /api/* para o computador de casa;
// - em casa: bloqueia quem chega pelo túnel sem o segredo da ponte.
const SITE = new Set(["/", "/recursos", "/como-funciona", "/piloto-automatico", "/de-longe", "/instalar", "/perguntas", "/privacidade", "/legal", "/robots.txt", "/sitemap.xml"]);
// telas do painel (pastas de app/(painel)); tela nova entra aqui. O que não é site nem painel cai na página 404
const PAINEL = /^\/(acesso-remoto|agenda|ao-vivo|apps|atalhos|automacoes|canais|capturas|cenas|controle|diagnostico|dormir|estatisticas|favoritos|limite|mensagens|midia|painel|piloto|relatorio|sistema|som|visual)(\/|$)/;

export async function proxy(req: NextRequest) {
  const path = req.nextUrl.pathname;

  if (!isRemote()) {
    if (cameThroughTunnel(req.headers) && !hasBridgeSecret(req.headers.get(BRIDGE_HEADER))) {
      return NextResponse.json({ error: "Acesso pela internet só através do site oficial" }, { status: 401 });
    }
    return NextResponse.next();
  }

  // na internet, sem TV_PIN configurado ninguém entra (em casa, o código é opcional)
  const authed = authEnabled() && isAuthorized(req.cookies.get(AUTH_COOKIE)?.value);
  const isApi = path.startsWith("/api/");

  // site público: não toca na TV nem na casa
  if (SITE.has(path) || LEGAL_LINKS.some(([h]) => h === path)) return NextResponse.next();
  if (path.startsWith("/legal/")) return NextResponse.rewrite(new URL("/nao-existe", req.url)); // documento que não existe responde 404 de verdade
  if (path === "/api/auth" || path === "/api/bridge") return NextResponse.next();
  if (!authed) {
    if (isApi || path === "/tv") return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    if (PAINEL.test(path)) return NextResponse.redirect(new URL("/login", req.url));
    return NextResponse.next();
  }
  if (!isApi && path !== "/tv") return NextResponse.next();

  const ep = await bridgeEndpoint();
  if (!ep) {
    return NextResponse.json(
      { error: "O computador de casa está fora do ar. Rode `npm run casa` no Mac para ligar a ponte." },
      { status: 503 },
    );
  }
  const target = new URL(path + req.nextUrl.search, ep.url);
  const headers = new Headers(req.headers);
  headers.set(BRIDGE_HEADER, process.env.BRIDGE_SECRET ?? "");
  headers.delete("cookie");
  headers.set("x-forwarded-host", req.nextUrl.host);
  // se o túnel mudou de endereço, a próxima requisição relê o Blob
  if (Date.now() - ep.at > 60_000 && Math.random() < 0.05) forgetBridge();
  return NextResponse.rewrite(target, { request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|brand/|icon.svg|manifest.webmanifest).*)"],
};
