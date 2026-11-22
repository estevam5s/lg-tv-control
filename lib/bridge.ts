import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Ponte Vercel <-> computador de casa.
 * - Em casa, `npm run ponte` abre um túnel (Cloudflare) e publica o endereço, criptografado, no Blob privado.
 * - Na Vercel (BRIDGE_MODE=remote) o proxy lê esse endereço e repassa /api/* com o cabeçalho x-bridge-secret.
 * - O servidor de casa só aceita requisições que chegam pelo túnel se trouxerem esse segredo.
 */
export const BRIDGE_PATH = "ponte/endereco.json";
export const BRIDGE_HEADER = "x-bridge-secret";

export const isRemote = () => process.env.BRIDGE_MODE === "remote";

const key = () => createHash("sha256").update(process.env.BRIDGE_SECRET ?? "").digest();

export function sealEndpoint(url: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([c.update(JSON.stringify({ url, at: Date.now() }), "utf8"), c.final()]);
  return JSON.stringify({ iv: iv.toString("base64"), tag: c.getAuthTag().toString("base64"), data: data.toString("base64") });
}

export function openEndpoint(sealed: string): { url: string; at: number } {
  const { iv, tag, data } = JSON.parse(sealed) as Record<string, string>;
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return JSON.parse(Buffer.concat([d.update(Buffer.from(data, "base64")), d.final()]).toString("utf8"));
}

/** O pedido traz o segredo correto da ponte? */
export function hasBridgeSecret(headerValue: string | null | undefined) {
  const secret = process.env.BRIDGE_SECRET;
  if (!secret || !headerValue) return false;
  const a = Buffer.from(headerValue);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Chegou pela internet (túnel do Cloudflare) em vez da rede de casa? */
export function cameThroughTunnel(h: Headers) {
  return Boolean(h.get("cf-connecting-ip") || h.get("cf-ray"));
}
