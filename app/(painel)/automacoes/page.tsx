"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, CalendarClock, Pencil, Play, Plus, Trash2, X } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useApps } from "@/components/use-apps";
import { Button, Empty, Input, Label, PageHeader, Section, Select, Spinner, Textarea } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Step =
  | { kind: "request"; uri: string; payload?: Record<string, unknown>; label?: string }
  | { kind: "button"; name: string }
  | { kind: "wait"; ms: number }
  | { kind: "power"; action: "on" | "off" | "screenOff" | "screenOn" }
  | { kind: "text"; text: string; enter?: boolean };
type Macro = { id: string; name: string; steps: Step[] };
type Schedule = { id: string; macroId: string; time: string; days: number[]; enabled: boolean; lastRun?: string };
type InputDev = { id: string; label: string };

const DAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const POWER_LABEL = { on: "Ligar a TV", off: "Desligar a TV", screenOff: "Apagar a tela", screenOn: "Acender a tela" };
const BUTTONS = ["HOME", "BACK", "ENTER", "UP", "DOWN", "LEFT", "RIGHT", "MENU", "QMENU", "INFO", "EXIT", "PLAY", "PAUSE", "STOP", "MUTE", "VOLUMEUP", "VOLUMEDOWN", "CHANNELUP", "CHANNELDOWN", "RED", "GREEN", "YELLOW", "BLUE"];

function describe(s: Step) {
  switch (s.kind) {
    case "request": return s.label ?? s.uri.replace("ssap://", "");
    case "button": return `Apertar ${s.name}`;
    case "wait": return `Esperar ${s.ms / 1000}s`;
    case "power": return POWER_LABEL[s.action];
    case "text": return `Digitar "${s.text}"${s.enter ? " e Enter" : ""}`;
  }
}

export default function AutomationsPage() {
  const { notify } = useTv();
  const macros = useFetch<Macro[]>("/api/macros");
  const schedules = useFetch<Schedule[]>("/api/schedules");
  const [editing, setEditing] = useState<Macro | null>(null);

  const run = async (m: Macro) => {
    try {
      await apiFetch("/api/macros/run", { json: { id: m.id } });
      notify(`"${m.name}" concluída`);
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  return (
    <>
      <PageHeader
        title="Automações"
        desc="Sequências de comandos com um clique, e agendamentos que rodam sozinhos enquanto este servidor estiver ligado."
        actions={<Button variant="primary" onClick={() => setEditing({ id: "", name: "", steps: [] })}><Plus className="h-4 w-4" /> Nova automação</Button>}
      />

      {editing && (
        <Editor
          initial={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); macros.reload(); }}
        />
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_380px]">
        <Section id="lista" title="Suas automações">
          {!macros.data ? <Spinner /> : macros.data.length === 0 ? <Empty>Nenhuma automação ainda.</Empty> : (
            <div className="space-y-2">
              {macros.data.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center gap-3 rounded-md border border-line px-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium">{m.name}</div>
                    <div className="truncate text-xs text-dim">{m.steps.map(describe).join(" › ")}</div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="primary" action={() => run(m)}><Play className="h-3.5 w-3.5" /> Rodar</Button>
                    <Button size="sm" variant="ghost" onClick={() => setEditing(m)} title="Editar"><Pencil className="h-4 w-4" /></Button>
                    <Button size="sm" variant="ghost" title="Excluir" action={async () => {
                      if (!confirm(`Excluir "${m.name}"? Os agendamentos dela também serão removidos.`)) return;
                      await apiFetch(`/api/macros?id=${m.id}`, { method: "DELETE" });
                      macros.reload();
                      schedules.reload();
                    }}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Section>

        <Schedules macros={macros.data ?? []} schedules={schedules.data} reload={schedules.reload} />
      </div>
    </>
  );
}

function Schedules({ macros, schedules, reload }: { macros: Macro[]; schedules?: Schedule[]; reload: () => void }) {
  const { notify } = useTv();
  const [form, setForm] = useState({ macroId: "", time: "22:00", days: [1, 2, 3, 4, 5] });

  const save = async (s: Partial<Schedule>) => {
    try {
      await apiFetch("/api/schedules", { json: s });
      reload();
      return true;
    } catch (e) {
      notify((e as Error).message, "error");
      return false;
    }
  };

  return (
    <Section id="agendamentos" title="Agendamentos" desc="Horário deste computador." actions={<CalendarClock className="h-4 w-4 text-muted" />}>
      <form
        className="space-y-3 rounded-md border border-line p-3"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await save({ ...form, enabled: true, macroId: form.macroId || macros[0]?.id })) notify("Agendamento criado");
        }}
      >
        <div className="grid grid-cols-[1fr_110px] gap-2">
          <label>
            <Label>Automação</Label>
            <Select value={form.macroId || macros[0]?.id || ""} onChange={(e) => setForm({ ...form, macroId: e.target.value })}>
              {macros.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </Select>
          </label>
          <label>
            <Label>Horário</Label>
            <Input type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} />
          </label>
        </div>
        <div className="flex gap-1">
          {DAYS.map((d, i) => (
            <button
              type="button"
              key={d}
              onClick={() => setForm({ ...form, days: form.days.includes(i) ? form.days.filter((x) => x !== i) : [...form.days, i].sort() })}
              className={cn("h-8 flex-1 rounded text-xs", form.days.includes(i) ? "bg-accent text-accent-fg" : "border border-line text-muted")}
            >
              {d}
            </button>
          ))}
        </div>
        <Button type="submit" className="w-full" disabled={!macros.length}>Agendar</Button>
      </form>

      <div className="mt-3 space-y-2">
        {!schedules ? <Spinner /> : schedules.length === 0 ? <p className="text-sm text-muted">Nada agendado.</p> : schedules.map((s) => (
          <div key={s.id} className={cn("flex items-center gap-3 rounded-md border border-line px-3 py-2", !s.enabled && "opacity-50")}>
            <span className="font-mono text-lg tabular-nums">{s.time}</span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm">{macros.find((m) => m.id === s.macroId)?.name ?? "Automação removida"}</div>
              <div className="text-xs text-dim">{s.days.length === 7 ? "Todos os dias" : s.days.map((d) => DAYS[d]).join(", ")}</div>
            </div>
            <input type="checkbox" checked={s.enabled} onChange={(e) => save({ ...s, enabled: e.target.checked })} title="Ativo" />
            <button onClick={async () => { await apiFetch(`/api/schedules?id=${s.id}`, { method: "DELETE" }); reload(); }} className="p-1 text-muted hover:text-fg" title="Excluir">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </Section>
  );
}

type Draft = { type: string; value: string; extra: string };

function Editor({ initial, onClose, onSaved }: { initial: Macro; onClose: () => void; onSaved: () => void }) {
  const { notify } = useTv();
  const apps = useApps();
  const inputs = useFetch<InputDev[]>("/api/tv/inputs");
  const [name, setName] = useState(initial.name);
  const [steps, setSteps] = useState<Step[]>(initial.steps);
  const [d, setD] = useState<Draft>({ type: "app", value: "", extra: "" });

  const build = (): Step | null => {
    switch (d.type) {
      case "app": {
        const a = apps?.find((x) => x.id === (d.value || apps?.[0]?.id));
        return a ? { kind: "request", uri: "ssap://system.launcher/launch", payload: { id: a.id }, label: `Abrir ${a.title}` } : null;
      }
      case "input": {
        const i = inputs.data?.find((x) => x.id === (d.value || inputs.data?.[0]?.id));
        return i ? { kind: "request", uri: "ssap://tv/switchInput", payload: { inputId: i.id }, label: `Ir para ${i.label}` } : null;
      }
      case "volume": {
        const v = Math.max(0, Math.min(100, Number(d.value) || 0));
        return { kind: "request", uri: "ssap://audio/setVolume", payload: { volume: v }, label: `Volume ${v}` };
      }
      case "mute":
        return { kind: "request", uri: "ssap://audio/setMute", payload: { mute: d.value !== "off" }, label: d.value === "off" ? "Tirar o mudo" : "Mutar" };
      case "button":
        return { kind: "button", name: d.value || BUTTONS[0] };
      case "wait":
        return { kind: "wait", ms: Math.max(0.5, Number(d.value) || 1) * 1000 };
      case "power":
        return { kind: "power", action: (d.value || "on") as "on" };
      case "toast":
        return d.value.trim() ? { kind: "request", uri: "ssap://system.notifications/createToast", payload: { message: d.value.trim() }, label: `Aviso "${d.value.trim()}"` } : null;
      case "url": {
        const u = /^https?:\/\//.test(d.value) ? d.value : `https://${d.value}`;
        return d.value.trim() ? { kind: "request", uri: "ssap://system.launcher/open", payload: { target: u }, label: `Abrir ${u}` } : null;
      }
      case "text":
        return d.value ? { kind: "text", text: d.value, enter: d.extra === "enter" } : null;
      case "raw": {
        if (!/^ssap:\/\//.test(d.value)) return null;
        try {
          return { kind: "request", uri: d.value.trim(), payload: d.extra.trim() ? JSON.parse(d.extra) : undefined };
        } catch {
          notify("JSON inválido no payload", "error");
          return null;
        }
      }
    }
    return null;
  };

  const add = () => {
    const s = build();
    if (!s) return notify("Preencha o passo", "error");
    setSteps([...steps, s]);
    setD({ ...d, value: "", extra: "" });
  };
  const move = (i: number, dir: -1 | 1) => {
    const next = [...steps];
    [next[i], next[i + dir]] = [next[i + dir], next[i]];
    setSteps(next);
  };

  return (
    <Section
      className="mb-4 border-accent/40"
      title={initial.id ? `Editar "${initial.name}"` : "Nova automação"}
      actions={<button onClick={onClose} className="p-1 text-muted hover:text-fg" aria-label="Fechar"><X className="h-4 w-4" /></button>}
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <label className="block">
            <Label>Nome</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Futebol no domingo" />
          </label>
          <div>
            <Label>Passos, na ordem</Label>
            {steps.length === 0 ? <Empty>Adicione passos ao lado.</Empty> : (
              <ol className="space-y-1.5">
                {steps.map((s, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-md border border-line bg-bg px-2.5 py-1.5 text-sm">
                    <span className="w-5 font-mono text-xs text-dim">{i + 1}</span>
                    <span className="flex-1 truncate">{describe(s)}</span>
                    <button disabled={i === 0} onClick={() => move(i, -1)} className="p-1 text-muted hover:text-fg disabled:opacity-30" aria-label="Subir"><ArrowUp className="h-3.5 w-3.5" /></button>
                    <button disabled={i === steps.length - 1} onClick={() => move(i, 1)} className="p-1 text-muted hover:text-fg disabled:opacity-30" aria-label="Descer"><ArrowDown className="h-3.5 w-3.5" /></button>
                    <button onClick={() => setSteps(steps.filter((_, j) => j !== i))} className="p-1 text-muted hover:text-bad" aria-label="Remover"><Trash2 className="h-3.5 w-3.5" /></button>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>

        <div className="space-y-3 rounded-md border border-line p-3">
          <label className="block">
            <Label>Adicionar passo</Label>
            <Select value={d.type} onChange={(e) => setD({ type: e.target.value, value: "", extra: "" })}>
              <option value="app">Abrir app</option>
              <option value="input">Trocar entrada</option>
              <option value="volume">Definir volume</option>
              <option value="mute">Mudo</option>
              <option value="power">Energia</option>
              <option value="button">Apertar botão</option>
              <option value="wait">Esperar</option>
              <option value="toast">Aviso na tela</option>
              <option value="url">Abrir site</option>
              <option value="text">Digitar texto</option>
              <option value="raw">Comando SSAP (avançado)</option>
            </Select>
          </label>

          {d.type === "app" && (
            <Select value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })}>
              {(apps ?? []).map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
            </Select>
          )}
          {d.type === "input" && (
            <Select value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })}>
              {(inputs.data ?? []).map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
            </Select>
          )}
          {d.type === "volume" && <Input type="number" min={0} max={100} value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} placeholder="0 a 100" />}
          {d.type === "mute" && (
            <Select value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })}>
              <option value="on">Mutar</option>
              <option value="off">Tirar o mudo</option>
            </Select>
          )}
          {d.type === "power" && (
            <Select value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })}>
              {Object.entries(POWER_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </Select>
          )}
          {d.type === "button" && (
            <Select value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })}>
              {BUTTONS.map((b) => <option key={b}>{b}</option>)}
            </Select>
          )}
          {d.type === "wait" && <Input type="number" min={0.5} step={0.5} value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} placeholder="Segundos" />}
          {d.type === "toast" && <Input value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} placeholder="Mensagem" />}
          {d.type === "url" && <Input value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} placeholder="exemplo.com.br" />}
          {d.type === "text" && (
            <>
              <Input value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} placeholder="Texto" />
              <label className="flex items-center gap-2 text-sm text-muted">
                <input type="checkbox" checked={d.extra === "enter"} onChange={(e) => setD({ ...d, extra: e.target.checked ? "enter" : "" })} /> Apertar Enter depois
              </label>
            </>
          )}
          {d.type === "raw" && (
            <>
              <Input value={d.value} onChange={(e) => setD({ ...d, value: e.target.value })} placeholder="ssap://audio/setVolume" className="font-mono" />
              <Textarea rows={3} value={d.extra} onChange={(e) => setD({ ...d, extra: e.target.value })} placeholder='{"volume": 20}' className="font-mono text-xs" />
            </>
          )}
          <Button className="w-full" onClick={add}><Plus className="h-4 w-4" /> Adicionar passo</Button>
        </div>
      </div>

      <div className="mt-4 flex justify-end gap-2 border-t border-line pt-4">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" action={async () => {
          try {
            await apiFetch("/api/macros", { json: { id: initial.id || undefined, name, steps } });
            notify("Automação salva");
            onSaved();
          } catch (e) {
            notify((e as Error).message, "error");
          }
        }}>Salvar</Button>
      </div>
    </Section>
  );
}
