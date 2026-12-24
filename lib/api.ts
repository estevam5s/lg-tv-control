import { NextRequest, NextResponse } from "next/server";
import { AUTH_COOKIE, isAuthorized } from "./auth";
import { BRIDGE_HEADER, hasBridgeSecret } from "./bridge";
import { TvError } from "./tv/connection";

type Handler<C> = (req: NextRequest, ctx: C) => Promise<Response | unknown>;

/** Envolve um route handler: checa o PIN, converte retorno em JSON e erros em status HTTP. */
export function api<C = unknown>(fn: Handler<C>) {
  return async (req: NextRequest, ctx: C) => {
    if (!isAuthorized(req.cookies.get(AUTH_COOKIE)?.value) && !hasBridgeSecret(req.headers.get(BRIDGE_HEADER))) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    try {
      const out = await fn(req, ctx);
      if (out instanceof Response) return out;
      return NextResponse.json(out ?? { ok: true });
    } catch (e) {
      const status = e instanceof TvError ? e.code : 500;
      return NextResponse.json({ error: (e as Error).message }, { status });
    }
  };
}

export async function body<T>(req: NextRequest): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new TvError("JSON inválido", 400);
  }
}
