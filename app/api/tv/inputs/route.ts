import { connection } from "next/server";
import { api } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  const r = await tv.request<{ devices?: Array<Record<string, unknown>> }>("ssap://tv/getExternalInputList");
  return (r.devices ?? []).map((d) => ({
    id: String(d.id),
    label: String(d.label ?? d.id),
    icon: d.icon as string | undefined,
    connected: Boolean(d.connected),
    appId: d.appId as string | undefined,
  }));
});
