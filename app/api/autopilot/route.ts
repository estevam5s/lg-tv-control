import { connection } from "next/server";
import { api, body } from "@/lib/api";
import { pilotState, startPilot, stopPilot } from "@/lib/tv/autopilot";

export const GET = api(async () => {
  await connection();
  return pilotState();
});

export const POST = api(async (req) => {
  const { goal, maxSteps } = await body<{ goal: string; maxSteps?: number }>(req);
  await startPilot(String(goal ?? ""), Number(maxSteps) || 25);
  return pilotState();
});

export const DELETE = api(async () => {
  stopPilot();
  return pilotState();
});
