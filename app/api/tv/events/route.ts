import { NextRequest } from "next/server";
import { AUTH_COOKIE, isAuthorized } from "@/lib/auth";
import { BRIDGE_HEADER, hasBridgeSecret } from "@/lib/bridge";
import { tv, type LogEntry, type TvState } from "@/lib/tv/connection";

// Server-Sent Events: empurra o estado da TV (volume, app aberto, canal...) em tempo real.
export async function GET(req: NextRequest) {
  if (!isAuthorized(req.cookies.get(AUTH_COOKIE)?.value) && !hasBridgeSecret(req.headers.get(BRIDGE_HEADER))) return new Response("Não autorizado", { status: 401 });
  tv.ensure().catch(() => {});
  const enc = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(ctrl) {
      const send = (event: string, data: unknown) => {
        try {
          ctrl.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
        } catch {
          cleanup();
        }
      };
      const onState = (s: TvState) => send("state", s);
      const onLog = (l: LogEntry) => send("log", l);
      tv.on("state", onState);
      tv.on("log", onLog);
      const ping = setInterval(() => send("ping", Date.now()), 15000);
      send("state", tv.state);
      cleanup = () => {
        clearInterval(ping);
        tv.off("state", onState);
        tv.off("log", onLog);
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try { ctrl.close(); } catch {}
      });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform", Connection: "keep-alive" },
  });
}
