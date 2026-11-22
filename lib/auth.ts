import { createHmac, timingSafeEqual } from "node:crypto";

// PIN opcional: defina TV_PIN no .env.local para exigir senha (útil se outras pessoas usam a sua rede).
const PIN = process.env.TV_PIN ?? "";
export const AUTH_COOKIE = "lgtv_session";

export function authEnabled() {
  return PIN.length > 0;
}

export function sessionToken() {
  return createHmac("sha256", PIN).update("lgtv-session-v1").digest("hex");
}

export function checkPin(pin: string) {
  const a = Buffer.from(createHmac("sha256", "cmp").update(pin).digest("hex"));
  const b = Buffer.from(createHmac("sha256", "cmp").update(PIN).digest("hex"));
  return timingSafeEqual(a, b);
}

export function isAuthorized(cookieValue: string | undefined) {
  if (!authEnabled()) return true;
  if (!cookieValue) return false;
  const a = Buffer.from(cookieValue);
  const b = Buffer.from(sessionToken());
  return a.length === b.length && timingSafeEqual(a, b);
}
