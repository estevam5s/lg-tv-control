"use client";

import { useState } from "react";
import { BellRing, MessageSquare, Plus, Trash2 } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { Button, Input, Label, PageHeader, Section, Textarea } from "@/components/ui";

const QUICK = ["O jantar está pronto", "Hora de dormir", "Alguém no portão", "Desligando a TV em 5 minutos", "Tem visita chegando"];

export default function MessagesPage() {
  const { call } = useTv();
  const [toast, setToast] = useState("");
  const [title, setTitle] = useState("");
  const [msg, setMsg] = useState("");
  const [buttons, setButtons] = useState<string[]>(["Ok"]);
  const [alertId, setAlertId] = useState<string | null>(null);

  return (
    <>
      <PageHeader title="Mensagens na tela" desc="Avisos que aparecem por cima do que estiver passando na TV." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Section title="Aviso rápido" desc="Aparece no canto da tela e some sozinho em alguns segundos." actions={<MessageSquare className="h-4 w-4 text-muted" />}>
          <form className="flex gap-2" onSubmit={async (e) => {
            e.preventDefault();
            if (!toast.trim()) return;
            await call("ssap://system.notifications/createToast", { message: toast.trim() }, "Aviso enviado");
            setToast("");
          }}>
            <Input value={toast} onChange={(e) => setToast(e.target.value)} placeholder="Escreva o aviso" maxLength={200} />
            <Button type="submit" variant="primary" disabled={!toast.trim()}>Enviar</Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button key={q} onClick={() => call("ssap://system.notifications/createToast", { message: q }, "Aviso enviado")} className="rounded-md border border-line px-2.5 py-1.5 text-xs text-muted hover:bg-raised hover:text-fg">
                {q}
              </button>
            ))}
          </div>
        </Section>

        <Section title="Alerta com botões" desc="Fica na tela até alguém apertar um botão no controle." actions={<BellRing className="h-4 w-4 text-muted" />}>
          <div className="space-y-3">
            <label className="block"><Label>Título</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Opcional" /></label>
            <label className="block"><Label>Mensagem</Label><Textarea rows={3} value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Ex.: Já fez a lição de casa?" /></label>
            <div>
              <Label hint="até 3">Botões</Label>
              <div className="space-y-2">
                {buttons.map((b, i) => (
                  <div key={i} className="flex gap-2">
                    <Input value={b} onChange={(e) => setButtons(buttons.map((x, j) => (j === i ? e.target.value : x)))} />
                    {buttons.length > 1 && <Button variant="ghost" size="icon" onClick={() => setButtons(buttons.filter((_, j) => j !== i))} aria-label="Remover"><Trash2 className="h-4 w-4" /></Button>}
                  </div>
                ))}
                {buttons.length < 3 && <Button size="sm" variant="ghost" onClick={() => setButtons([...buttons, ""])}><Plus className="h-4 w-4" /> Botão</Button>}
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="primary" disabled={!msg.trim()} action={async () => {
                const message = title.trim() ? `${title.trim()}\n${msg.trim()}` : msg.trim();
                const r = await call<{ alertId?: string }>(
                  "ssap://system.notifications/createAlert",
                  { message, modal: false, buttons: buttons.filter((b) => b.trim()).map((label) => ({ label: label.trim(), focus: false })) },
                  "Alerta na tela",
                );
                if (r?.alertId) setAlertId(r.alertId);
              }}>Mostrar alerta</Button>
              {alertId && (
                <Button action={async () => { await call("ssap://system.notifications/closeAlert", { alertId }, "Alerta fechado"); setAlertId(null); }}>
                  Fechar alerta
                </Button>
              )}
            </div>
          </div>
        </Section>
      </div>
    </>
  );
}
