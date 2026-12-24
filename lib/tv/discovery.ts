import dgram from "node:dgram";

export type FoundTv = { ip: string; name: string; location?: string };

/** Busca TVs LG webOS por SSDP (o mesmo anúncio que o app da LG usa). */
export async function discoverTvs(timeoutMs = 4000): Promise<FoundTv[]> {
  const found = new Map<string, FoundTv>();
  const sock = dgram.createSocket({ type: "udp4", reuseAddr: true });
  await new Promise<void>((res) => sock.bind(() => res()));
  sock.on("message", (msg, rinfo) => {
    const text = msg.toString();
    if (!/lge|webos/i.test(text)) return;
    const name = /DLNADeviceName\.lge\.com:\s*(.+)/i.exec(text)?.[1];
    const location = /LOCATION:\s*(.+)/i.exec(text)?.[1]?.trim();
    const prev = found.get(rinfo.address);
    found.set(rinfo.address, {
      ip: rinfo.address,
      name: name ? decodeURIComponent(name.trim()) : prev?.name ?? "LG webOS TV",
      location: prev?.location ?? location,
    });
  });
  const targets = ["urn:lge-com:service:webos-second-screen:1", "urn:dial-multiscreen-org:service:dial:1", "ssdp:all"];
  for (const st of targets) {
    const m = `M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: ${st}\r\n\r\n`;
    sock.send(m, 1900, "239.255.255.250");
  }
  await new Promise((r) => setTimeout(r, timeoutMs));
  sock.close();
  return [...found.values()];
}
