"use client";

import { FastForward, Pause, Play, Rewind, Square, Volume1, Volume2, VolumeX } from "lucide-react";
import { LiveView } from "@/components/live-view";
import { WatchingCard } from "@/components/watching-card";
import { useTv } from "@/components/tv-provider";
import { Button, PageHeader, Section } from "@/components/ui";

export default function LivePage() {
  const { state, button, call } = useTv();
  return (
    <>
      <PageHeader title="Ao vivo" desc="Espelho da tela da TV, com o que está passando e os controles de reprodução." />
      <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
        <LiveView />
        <div className="space-y-4">
          <WatchingCard />
          <Section title="Reprodução">
            <div className="grid grid-cols-5 gap-2">
              <Button size="icon" onClick={() => button("REWIND")} aria-label="Retroceder"><Rewind className="h-4 w-4" /></Button>
              <Button size="icon" onClick={() => button("PLAY")} aria-label="Play"><Play className="h-4 w-4" /></Button>
              <Button size="icon" onClick={() => button("PAUSE")} aria-label="Pausar"><Pause className="h-4 w-4" /></Button>
              <Button size="icon" onClick={() => button("STOP")} aria-label="Parar"><Square className="h-3.5 w-3.5" /></Button>
              <Button size="icon" onClick={() => button("FASTFORWARD")} aria-label="Avançar"><FastForward className="h-4 w-4" /></Button>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Button onClick={() => button("VOLUMEDOWN")} aria-label="Volume -"><Volume1 className="h-4 w-4" /></Button>
              <Button variant={state?.muted ? "primary" : "default"} onClick={() => call("ssap://audio/setMute", { mute: !state?.muted })} aria-label="Mudo">
                <VolumeX className="h-4 w-4" /> {state?.volume ?? "-"}
              </Button>
              <Button onClick={() => button("VOLUMEUP")} aria-label="Volume +"><Volume2 className="h-4 w-4" /></Button>
            </div>
          </Section>
          <p className="px-1 text-xs leading-relaxed text-dim">
            A TV só permite tirar fotos da tela, cerca de uma por segundo. Por isso o espelho mostra cerca de um quadro por segundo, com 1 a 2 segundos de atraso e sem som.
          </p>
        </div>
      </div>
    </>
  );
}
