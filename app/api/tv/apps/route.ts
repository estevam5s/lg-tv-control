import { connection } from "next/server";
import { api } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

type LaunchPoint = { id: string; title: string; icon?: string; largeIcon?: string; bgColor?: string; removable?: boolean; systemApp?: boolean };

export const GET = api(async () => {
  await connection();
  const r = await tv.request<{ launchPoints?: LaunchPoint[] }>("ssap://com.webos.applicationManager/listLaunchPoints");
  return (r.launchPoints ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    icon: a.largeIcon || a.icon,
    bgColor: a.bgColor,
    systemApp: Boolean(a.systemApp),
  }));
});
