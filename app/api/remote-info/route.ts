import QRCode from "qrcode";
import { connection } from "next/server";
import { api } from "@/lib/api";
import { isRemote } from "@/lib/bridge";
import { bridgeEndpoint } from "@/lib/bridge-resolve";

// Estado do acesso de fora de casa. Respondido pelo servidor de casa (a Vercel repassa).
export const GET = api(async () => {
  await connection();
  const remoteUrl = process.env.REMOTE_URL ?? null;
  const configured = Boolean(process.env.BRIDGE_SECRET && process.env.BLOB_READ_WRITE_TOKEN);
  const ep = configured ? await bridgeEndpoint(true) : null;
  return {
    remoteUrl,
    configured,
    servedBy: isRemote() ? "vercel" : "casa",
    bridge: ep ? { publishedAt: ep.at, ageSec: Math.round((Date.now() - ep.at) / 1000) } : null,
    qr: remoteUrl ? await QRCode.toString(remoteUrl, { type: "svg", margin: 1, color: { dark: "#0c0d0f", light: "#ffffff" } }) : null,
  };
});
