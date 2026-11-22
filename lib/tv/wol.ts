import dgram from "node:dgram";
import os from "node:os";

/** Envia o "magic packet" do Wake-on-LAN para todos os broadcasts IPv4 locais. */
export async function wakeOnLan(mac: string) {
  const hex = mac.replace(/[^0-9a-f]/gi, "");
  if (hex.length !== 12) throw new Error("MAC inválido: " + mac);
  const macBuf = Buffer.from(hex, "hex");
  const packet = Buffer.alloc(102, 0xff);
  for (let i = 0; i < 16; i++) macBuf.copy(packet, 6 + i * 6);

  const targets = new Set(["255.255.255.255"]);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const ni of list ?? []) {
      if (ni.family !== "IPv4" || ni.internal) continue;
      const ip = ni.address.split(".").map(Number);
      const mask = ni.netmask.split(".").map(Number);
      targets.add(ip.map((b, i) => (b & mask[i]) | (~mask[i] & 255)).join("."));
    }
  }

  const sock = dgram.createSocket("udp4");
  await new Promise<void>((res) => sock.bind(() => res()));
  sock.setBroadcast(true);
  for (const t of targets) {
    for (const port of [9, 7]) {
      for (let n = 0; n < 3; n++) {
        await new Promise<void>((res) => sock.send(packet, port, t, () => res()));
      }
    }
  }
  sock.close();
  return [...targets];
}
