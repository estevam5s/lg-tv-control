import { api, body } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

export const POST = api(async (req) => {
  const { minutes } = await body<{ minutes: number | null }>(req);
  const m = minutes ? Math.max(1, Math.min(600, Math.round(minutes))) : null;
  tv.setSleepTimer(m);
  return { endsAt: tv.state.sleepTimerEndsAt ?? null };
});
