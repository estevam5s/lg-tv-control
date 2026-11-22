"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch } from "./client";

const cache = new Map<string, unknown>();

/** GET simples com cache em memória por sessão; reload() força nova busca. */
export function useFetch<T>(path: string | null) {
  const [data, setData] = useState<T | undefined>(() => (path ? (cache.get(path) as T) : undefined));
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(0);

  const fetchNow = useCallback(async () => {
    if (!path) return;
    try {
      const d = await apiFetch<T>(path);
      cache.set(path, d);
      setData(d);
      setError(undefined);
    } catch (e) {
      setError((e as Error).message);
    }
  }, [path]);

  useEffect(() => {
    if (!path) return;
    let alive = true;
    apiFetch<T>(path).then(
      (d) => {
        cache.set(path, d);
        if (alive) { setData(d); setError(undefined); }
      },
      (e: Error) => alive && setError(e.message),
    );
    return () => { alive = false; };
  }, [path]);

  const reload = useCallback(async () => {
    setBusy((b) => b + 1);
    await fetchNow();
    setBusy((b) => b - 1);
  }, [fetchNow]);

  return { data, error, loading: busy > 0 || (!!path && data === undefined && !error), reload, setData };
}
