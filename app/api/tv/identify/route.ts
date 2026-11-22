import { connection } from "next/server";
import { api } from "@/lib/api";
import { identifyEnabled, identifyNow } from "@/lib/tv/identify";
import { tv } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  return { enabled: identifyEnabled(), watching: tv.state.watching ?? null };
});

export const POST = api(async () => identifyNow());
