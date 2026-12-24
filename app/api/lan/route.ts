import os from "node:os";
import QRCode from "qrcode";
import { connection } from "next/server";
import { api } from "@/lib/api";

// Endereço deste computador na rede, para abrir o controle no celular.
export const GET = api(async (req) => {
  await connection();
  const port = req.nextUrl.port || process.env.PORT || "4747";
  const ips: string[] = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family === "IPv4" && !ni.internal && !ni.address.startsWith("169.254.")) ips.push(ni.address);
    }
  }
  const preferred = ips.find((ip) => ip.startsWith("192.168.")) ?? ips[0] ?? "localhost";
  const url = `http://${preferred}:${port}/controle`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#0c0d0f", light: "#ffffff" } });
  return { url, ips, svg };
});
