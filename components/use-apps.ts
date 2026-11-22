"use client";

import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/client";
import { useTv } from "./tv-provider";

export type TvApp = { id: string; title: string; icon?: string; bgColor?: string; systemApp: boolean };

let cache: TvApp[] | null = null;
let inflight: Promise<TvApp[]> | null = null;
const listeners = new Set<(a: TvApp[]) => void>();

export function loadApps(force = false): Promise<TvApp[]> {
  if (cache && !force) return Promise.resolve(cache);
  inflight ??= apiFetch<TvApp[]>("/api/tv/apps")
    .then((a) => {
      cache = a;
      listeners.forEach((l) => l(a));
      return a;
    })
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

const FALLBACK: Record<string, string> = {
  "com.webos.app.hdmi1": "HDMI 1",
  "com.webos.app.hdmi2": "HDMI 2",
  "com.webos.app.hdmi3": "HDMI 3",
  "com.webos.app.livetv": "TV ao vivo",
  "com.webos.app.home": "Início",
  "com.webos.app.browser": "Navegador",
  "youtube.leanback.v4": "YouTube",
  netflix: "Netflix",
};

export function useApps() {
  const { state } = useTv();
  const [apps, setApps] = useState<TvApp[] | null>(cache);
  const connected = state?.status === "connected";
  useEffect(() => {
    listeners.add(setApps);
    if (connected) loadApps().catch(() => {});
    return () => {
      listeners.delete(setApps);
    };
  }, [connected]);
  return apps;
}

export function useAppNames(): Record<string, string> {
  const apps = useApps();
  const map: Record<string, string> = { ...FALLBACK };
  for (const a of apps ?? []) map[a.id] = a.title;
  return map;
}
