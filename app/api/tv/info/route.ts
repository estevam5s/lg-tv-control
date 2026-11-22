import { connection } from "next/server";
import { api } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

// Junta as informações de sistema; cada item falha de forma independente.
export const GET = api(async () => {
  await connection();
  const ask = (uri: string) => tv.request(uri, {}, 6000).catch((e: Error) => ({ error: e.message }));
  const [system, software, services, apps, sound, power] = await Promise.all([
    ask("ssap://system/getSystemInfo"),
    ask("ssap://com.webos.service.update/getCurrentSWInformation"),
    ask("ssap://api/getServiceList"),
    ask("ssap://com.webos.applicationManager/listApps"),
    ask("ssap://com.webos.service.apiadapter/audio/getSoundOutput"),
    ask("ssap://com.webos.service.tvpower/power/getPowerState"),
  ]);
  const appList = (apps as { apps?: Array<{ id: string; title: string; version?: string }> }).apps;
  return {
    system,
    software,
    services: (services as { services?: unknown[] }).services ?? services,
    apps: appList?.map((a) => ({ id: a.id, title: a.title, version: a.version })) ?? apps,
    sound,
    power,
  };
});
