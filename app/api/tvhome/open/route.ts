import { api } from "@/lib/api";
import { openHomeOnTv } from "@/lib/tv/home";

export const POST = api(async (req) => {
  await openHomeOnTv(req.nextUrl.port || process.env.PORT || "4747");
  return { ok: true };
});
