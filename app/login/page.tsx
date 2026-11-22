"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { Button, Input } from "@/components/ui";
import { apiFetch } from "@/lib/client";

export default function LoginPage() {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <form
        className="w-full max-w-xs space-y-4 rounded-lg border border-line bg-surface p-6"
        onSubmit={async (e) => {
          e.preventDefault();
          setError("");
          try {
            await apiFetch("/api/auth", { json: { pin } });
            location.href = "/";
          } catch (err) {
            setError((err as Error).message);
          }
        }}
      >
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-accent" />
          <h1 className="font-semibold">Sala de Controle</h1>
        </div>
        <Input type="password" autoFocus autoCapitalize="characters" autoComplete="current-password" value={pin} onChange={(e) => setPin(e.target.value.trim())} placeholder="Código de acesso" />
        <p className="text-xs leading-relaxed text-dim">Digite o código de acesso. Ele fica salvo neste aparelho por 6 meses.</p>
        <p className="text-xs leading-relaxed text-dim">Digite o código de acesso. Ele fica salvo neste aparelho por 6 meses.</p>
        {error && <p className="text-sm text-bad">{error}</p>}
        <Button type="submit" variant="primary" className="w-full">Entrar</Button>
      </form>
    </div>
  );
}
