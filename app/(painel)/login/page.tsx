"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft } from "lucide-react";
import { Simbolo } from "@/components/site/marca";
import { Button, Input } from "@/components/ui";
import { apiFetch } from "@/lib/client";

export default function LoginPage() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-muted hover:text-fg"><ArrowLeft className="h-4 w-4" /> Voltar ao site</Link>
        <Simbolo className="mb-5 h-14 w-14 text-accent" />
        <h1 className="text-2xl font-semibold tracking-tight">Entrar na Sala de Controle</h1>
        <p className="mt-2 text-sm leading-relaxed text-muted">Digite o código de acesso. Ele fica salvo neste aparelho por 6 meses.</p>
        <form
          className="mt-6 space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            setError("");
            setBusy(true);
            try {
              await apiFetch("/api/auth", { json: { pin } });
              location.href = "/painel";
            } catch (err) {
              setError((err as Error).message);
              setBusy(false);
            }
          }}
        >
          <label className="block space-y-1.5 text-sm">
            <span>Código de acesso</span>
            <Input type="password" autoFocus autoCapitalize="characters" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value.trim())} />
          </label>
          {error && <p role="alert" className="text-sm text-bad">{error}</p>}
          <Button type="submit" variant="primary" className="w-full" disabled={busy || !pin}>{busy ? "Entrando" : "Entrar"}</Button>
        </form>
      </div>
    </div>
  );
}
