"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MonitorOff, Moon, Power } from "lucide-react";
import { Anel } from "@/components/anel";
import { useTv } from "@/components/tv-provider";
import { Button, Input, Label, PageHeader, Section, Select } from "@/components/ui";
import { suave } from "@/lib/cenas";
import { apiFetch } from "@/lib/client";
import { daqui, horaDe } from "@/lib/formato";
import { usePref } from "@/lib/pref";

export default function DormirPage() {
  const { state, notify, power, casa } = useTv();
  const [agora, setAgora] = useState(0);
  const [hora, setHora] = useState("23:30");
  const [total, setTotal] = usePref("lgtv:timer-total", 30);
  const [min, setMin] = useState(20);
  useEffect(() => {
    const bate = () => setAgora(Date.now());
    const p = setTimeout(bate, 0);
    const t = setInterval(bate, 1000);
    return () => { clearTimeout(p); clearInterval(t); };
  }, []);

  const fim = state?.sleepTimerEndsAt;
  const falta = fim && agora ? Math.max(0, fim - agora) : 0;
  const fora = casa === "fora";

  const marcar = async (m: number | null) => {
    try {
      await apiFetch("/api/tv/sleep", { json: { minutes: m } });
      if (m) setTotal(m);
      notify(m ? `A TV desliga às ${daqui(m)}` : "Timer cancelado");
    } catch (e) { notify((e as Error).message, "error"); }
  };
  const ate = () => {
    const [h, m] = hora.split(":").map(Number);
    const d = new Date();
    d.setHours(h, m, 0, 0);
    if (+d <= Date.now()) d.setDate(d.getDate() + 1);
    return Math.round((+d - Date.now()) / 60000);
  };

  return (
    <>
      <PageHeader title="Dormir" desc="A TV desliga sozinha depois que você pega no sono." />
      <div className="grid gap-4 lg:grid-cols-[minmax(300px,1fr)_1.4fr]">
        <Section title="Timer">
          <Anel parte={fim ? falta / (total * 60000) : 0}>
            {fim ? (
              <>
                <span className="font-mono text-4xl font-semibold tabular-nums">{Math.floor(falta / 60000)}:{String(Math.floor((falta % 60000) / 1000)).padStart(2, "0")}</span>
                <span className="mt-1 text-xs text-muted">desliga às {horaDe(fim)}</span>
              </>
            ) : (
              <><Moon className="mx-auto h-9 w-9 text-dim" /><span className="mt-2 text-sm text-muted">Nada marcado</span></>
            )}
          </Anel>
          <div className="mt-5 grid grid-cols-3 gap-2">
            {[15, 30, 45, 60, 90, 120].map((m) => <Button key={m} disabled={fora} action={() => marcar(m)}>{m} min</Button>)}
          </div>
          {fim && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              <Button action={() => marcar(Math.ceil(falta / 60000) + 15)}>Mais 15 min</Button>
              <Button variant="ghost" action={() => marcar(null)}>Cancelar</Button>
            </div>
          )}
        </Section>
        <div className="grid content-start gap-4 xl:grid-cols-2">
          <Section title="Numa hora certa" desc="Até 10 horas à frente.">
            <div className="flex gap-2">
              <Input type="time" value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Hora de desligar" />
              <Button variant="primary" disabled={fora || !hora} action={async () => {
                const m = ate();
                if (m > 600) return notify("Fica a mais de 10 horas. Use a Agenda para isso.", "error");
                await marcar(m);
              }}>Marcar</Button>
            </div>
          </Section>
          <Section title="Só a imagem" desc="O som continua. Aperte qualquer botão do controle para acender.">
            <Button className="w-full" disabled={fora} action={() => power("screenOff")}><MonitorOff className="h-4 w-4" /> Apagar a tela</Button>
          </Section>
          <Section className="xl:col-span-2" title="Som baixando até desligar" desc="Sai do volume de agora, chega em 1 e desliga a TV.">
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-40 flex-1"><Label>Em quanto tempo</Label><Select value={min} onChange={(e) => setMin(Number(e.target.value))}>{[10, 20, 30, 45, 60].map((m) => <option key={m} value={m}>{m} minutos</option>)}</Select></label>
              <Button variant="primary" disabled={fora} action={async () => {
                try {
                  await apiFetch("/api/macros", { json: { id: "dormir-aos-poucos", name: "Dormir aos poucos", steps: [...suave(Math.max(2, state?.volume ?? 12), 1, min), { kind: "power", action: "off" }] } });
                  apiFetch("/api/macros/run", { json: { id: "dormir-aos-poucos" } }).catch(() => {});
                  notify(`Boa noite. Desliga às ${daqui(min)}`);
                } catch (e) { notify((e as Error).message, "error"); }
              }}><Power className="h-4 w-4" /> Começar</Button>
            </div>
            <p className="mt-3 text-xs text-dim">Quer isso toda noite? Guarde a cena Dormir aos poucos em <Link href="/cenas" className="text-muted underline underline-offset-4 hover:text-fg">Cenas</Link> e marque o horário na <Link href="/agenda" className="text-muted underline underline-offset-4 hover:text-fg">Agenda</Link>.</p>
          </Section>
        </div>
      </div>
    </>
  );
}
