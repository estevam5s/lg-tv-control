// Sobe o servidor local (rede de casa) e a ponte com a Vercel juntos. Uso: npm run casa
import { spawn } from "node:child_process";

const run = (name, cmd, args) => {
  const p = spawn(cmd, args, { stdio: ["ignore", "pipe", "pipe"], env: process.env });
  const out = (d) => d.toString().split("\n").filter(Boolean).forEach((l) => console.log(`[${name}] ${l}`));
  p.stdout.on("data", out);
  p.stderr.on("data", out);
  return p;
};

const server = run("servidor", "npx", ["next", "start", "-H", "0.0.0.0", "-p", process.env.PORT || "4747"]);
const bridge = run("ponte", "node", ["scripts/ponte.mjs"]);
const stop = () => { bridge.kill("SIGINT"); server.kill("SIGINT"); setTimeout(() => process.exit(0), 1500); };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
