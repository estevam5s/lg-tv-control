// Ponte entre o site na Vercel e este computador.
// Abre um túnel rápido do Cloudflare para http://localhost:4747 e publica o endereço
// (criptografado com BRIDGE_SECRET) no Blob privado da Vercel. Uso: npm run ponte
import { spawn } from "node:child_process";
import { createCipheriv, createHash, randomBytes } from "node:crypto";
import fs from "node:fs";
import { put, del } from "@vercel/blob";

const PORT = process.env.PORT || "4747";
const PATH = "ponte/endereco.json";

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?\s*$/.exec(line);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
loadEnv(".env.local");

const { BRIDGE_SECRET, BLOB_READ_WRITE_TOKEN } = process.env;
if (!BRIDGE_SECRET || !BLOB_READ_WRITE_TOKEN) {
  console.error("[ponte] Faltam BRIDGE_SECRET e/ou BLOB_READ_WRITE_TOKEN no .env.local");
  process.exit(1);
}

const seal = (url) => {
  const key = createHash("sha256").update(BRIDGE_SECRET).digest();
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key, iv);
  const data = Buffer.concat([c.update(JSON.stringify({ url, at: Date.now() }), "utf8"), c.final()]);
  return JSON.stringify({ iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") });
};

const publish = (url) =>
  put(PATH, seal(url), { access: "private", allowOverwrite: true, addRandomSuffix: false, contentType: "application/json", token: BLOB_READ_WRITE_TOKEN });

let current = null;
let heartbeat = null;

function start() {
  const cf = spawn("cloudflared", ["tunnel", "--no-autoupdate", "--url", `http://localhost:${PORT}`], { stdio: ["ignore", "pipe", "pipe"] });
  const onData = async (buf) => {
    const m = /https:\/\/[a-z0-9-]+\.trycloudflare\.com/.exec(buf.toString());
    if (!m || m[0] === current) return;
    current = m[0];
    // o DNS do túnel leva alguns segundos para propagar
    for (let i = 0; i < 20; i++) {
      try {
        const r = await fetch(`${current}/api/tv/status`, { headers: { "x-bridge-secret": BRIDGE_SECRET }, signal: AbortSignal.timeout(5000) });
        if (r.status < 500) break;
      } catch {}
      await new Promise((r) => setTimeout(r, 2000));
    }
    await publish(current);
    console.log(`[ponte] no ar: o site da Vercel agora alcança este computador (${new Date().toLocaleTimeString("pt-BR")})`);
    clearInterval(heartbeat);
    heartbeat = setInterval(() => publish(current).catch((e) => console.error("[ponte] falha ao renovar:", e.message)), 5 * 60_000);
  };
  cf.stdout.on("data", onData);
  cf.stderr.on("data", onData);
  cf.on("exit", (code) => {
    console.error(`[ponte] cloudflared saiu (código ${code}); reabrindo em 5 s`);
    current = null;
    setTimeout(start, 5000);
  });
  return cf;
}

let proc = start();
const stop = async () => {
  clearInterval(heartbeat);
  proc.removeAllListeners("exit");
  proc.kill();
  try { await del(PATH, { token: BLOB_READ_WRITE_TOKEN }); } catch {}
  console.log("[ponte] desligada");
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
