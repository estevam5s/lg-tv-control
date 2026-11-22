export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  // na Vercel não existe TV: tudo vai pela ponte para o computador de casa
  if (process.env.BRIDGE_MODE === "remote") return;
  const { tv } = await import("./lib/tv/connection");
  const { startScheduler } = await import("./lib/tv/automation");
  startScheduler();
  const { startUsageTracking } = await import("./lib/tv/usage");
  startUsageTracking();
  const { startHomeAutoOpen } = await import("./lib/tv/home");
  startHomeAutoOpen(process.env.PORT || "4747");
  tv.ensure().catch(() => {});
}
