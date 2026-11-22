"use client";

import { DesktopRemote } from "@/components/remote/parts";
import { MobileRemote } from "@/components/remote/mobile";
import { useIsDesktop } from "@/lib/use-media";

export default function RemotePage() {
  return useIsDesktop() ? <DesktopRemote /> : <MobileRemote />;
}
