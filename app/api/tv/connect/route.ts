import { api } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

export const POST = api(async () => {
  await tv.reconnect();
  return tv.state;
});
