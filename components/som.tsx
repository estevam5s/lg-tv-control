"use client";

import { useRef, useState } from "react";
import { useTv } from "./tv-provider";
import { Select } from "./ui";

export const OUTPUTS: Record<string, string> = {
  tv_speaker: "Alto-falantes da TV",
  external_optical: "Saída óptica",
  external_arc: "HDMI ARC",
  external_speaker: "Caixa externa",
  lineout: "Saída de linha",
  headphone: "Fone de ouvido",
  bt_soundbar: "Bluetooth",
  tv_external_speaker: "TV + óptica",
};

/** Volume com resposta imediata na tela e um só comando enviado depois que a mão para. */
export function useVolume() {
  const { state, call } = useTv();
  const [local, setLocal] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const set = (v: number) => {
    setLocal(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await call("ssap://audio/setVolume", { volume: v });
      setLocal(null);
    }, 120);
  };
  return { vol: local ?? state?.volume ?? 0, set };
}

export function SoundOutput() {
  const { state, call } = useTv();
  const current = state?.soundOutput;
  return (
    <label className="mt-4 block">
      <span className="mb-1.5 block text-xs text-muted">Saída de áudio</span>
      <Select
        value={current ?? ""}
        onChange={(e) => call("ssap://com.webos.service.apiadapter/audio/changeSoundOutput", { output: e.target.value }, "Saída de áudio alterada")}
      >
        {!current && <option value="">Desconhecida</option>}
        {Object.entries(OUTPUTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
      </Select>
    </label>
  );
}
