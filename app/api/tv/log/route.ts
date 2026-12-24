import { connection } from "next/server";
import { api } from "@/lib/api";
import { tv } from "@/lib/tv/connection";

export const GET = api(async () => {
  await connection();
  return tv.logs.slice(-200);
});
