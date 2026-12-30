"use client";

import { useSyncExternalStore } from "react";

/** Preferência guardada neste navegador. Muda em todas as abas e componentes ao mesmo tempo. */
export function usePref<T>(key: string, fallback: T): [T, (v: T) => void] {
  const reserva = JSON.stringify(fallback);
  const value = useSyncExternalStore(
    (cb) => {
      window.addEventListener("lgtv-pref", cb);
      window.addEventListener("storage", cb);
      return () => {
        window.removeEventListener("lgtv-pref", cb);
        window.removeEventListener("storage", cb);
      };
    },
    () => localStorage.getItem(key) ?? reserva,
    () => reserva,
  );
  const set = (v: T) => {
    localStorage.setItem(key, JSON.stringify(v));
    window.dispatchEvent(new Event("lgtv-pref"));
  };
  let lido = fallback;
  try { lido = JSON.parse(value) as T; } catch { /* valor antigo ilegível: usa o padrão */ }
  return [lido, set];
}
