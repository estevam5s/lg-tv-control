import { connection } from "next/server";
import { api } from "@/lib/api";
import { stats } from "@/lib/tv/usage";

export const GET = api(async (req) => {
  await connection();
  const days = Math.max(1, Math.min(90, Number(req.nextUrl.searchParams.get("dias") ?? 7) || 7));
  return stats(days);
});
