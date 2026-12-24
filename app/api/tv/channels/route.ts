import { connection } from "next/server";
import { api } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  const r = await tv.request<{ channelList?: Array<Record<string, unknown>> }>("ssap://tv/getChannelList", {}, 15000);
  return (r.channelList ?? []).map((c) => ({
    channelId: String(c.channelId),
    channelNumber: String(c.channelNumber ?? ""),
    channelName: String(c.channelName ?? ""),
    hd: Boolean(c.HDTV),
    radio: Boolean(c.Radio),
    favorite: Array.isArray(c.favoriteGroup) && c.favoriteGroup.length > 0,
  }));
});
