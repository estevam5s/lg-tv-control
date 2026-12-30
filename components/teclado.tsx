"use client";

import { useEffect } from "react";
import { usePref } from "@/lib/pref";
import { useTv } from "./tv-provider";

/** Tecla do computador, botão que vai para a TV e o que ele faz. */
export const TECLAS: { tecla: string; mostra: string; botao: string; faz: string }[] = [
  { tecla: "ArrowUp", mostra: "↑", botao: "UP", faz: "Subir" },
  { tecla: "ArrowDown", mostra: "↓", botao: "DOWN", faz: "Descer" },
  { tecla: "ArrowLeft", mostra: "←", botao: "LEFT", faz: "Esquerda" },
  { tecla: "ArrowRight", mostra: "→", botao: "RIGHT", faz: "Direita" },
  { tecla: "Enter", mostra: "Enter", botao: "ENTER", faz: "Confirmar" },
  { tecla: "Backspace", mostra: "Apagar", botao: "BACK", faz: "Voltar" },
  { tecla: "h", mostra: "H", botao: "HOME", faz: "Tela inicial" },
  { tecla: "i", mostra: "I", botao: "INFO", faz: "Informações" },
  { tecla: "g", mostra: "G", botao: "GUIDE", faz: "Guia de programação" },
  { tecla: " ", mostra: "Espaço", botao: "PLAY", faz: "Tocar" },
  { tecla: "p", mostra: "P", botao: "PAUSE", faz: "Pausar" },
  { tecla: "+", mostra: "+", botao: "VOLUMEUP", faz: "Aumentar o som" },
  { tecla: "-", mostra: "-", botao: "VOLUMEDOWN", faz: "Baixar o som" },
  { tecla: "m", mostra: "M", botao: "MUTE", faz: "Mudo" },
  { tecla: "PageUp", mostra: "Page Up", botao: "CHANNELUP", faz: "Próximo canal" },
  { tecla: "PageDown", mostra: "Page Down", botao: "CHANNELDOWN", faz: "Canal anterior" },
];

export const botaoDaTecla = (key: string) => {
  const k = key.length === 1 ? key.toLowerCase() : key;
  if (/^\d$/.test(k)) return k;
  return TECLAS.find((t) => t.tecla === (k === "=" ? "+" : k))?.botao;
};

/** Com o modo ligado, as teclas valem em qualquer tela, menos dentro de campos e com ⌘, Ctrl ou Alt. */
export function TecladoGlobal() {
  const [ligado] = usePref("lgtv:teclado", false);
  const { button } = useTv();
  useEffect(() => {
    if (!ligado) return;
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, select, [contenteditable]")) return;
      const b = botaoDaTecla(e.key);
      if (!b) return;
      e.preventDefault();
      window.dispatchEvent(new CustomEvent("lgtv-tecla", { detail: b }));
      button(b);
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [ligado, button]);
  return null;
}
