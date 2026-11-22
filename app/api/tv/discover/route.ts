import { connection } from "next/server";
import { api } from "@/lib/api";
import { discoverTvs } from "@/lib/tv/discovery";

export const GET = api(async () => {
  await connection();
  return discoverTvs();
});
