"use client";

import { useEffect, useRef, useState } from "react";
import { Radar, RefreshCw, Send, Unplug } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { Button, Empty, Input, Label, PageHeader, Section, Spinner, Textarea } from "@/components/ui";
import { apiFetch, cn } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

const TABS = [
  { id: "conexao", label: "Conexão" },
  { id: "info", label: "Informações" },
  { id: "console", label: "Console SSAP" },
  { id: "log", label: "Registro" },
] as const;
type Tab = (typeof TABS)[number]["id"];

export default function SystemPage() {
  const [tab, setTabState] = useState<Tab>("conexao");
  // a aba acompanha o #hash da URL (os subitens da barra lateral apontam para cá)
  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1) as Tab;
      if (TABS.some((t) => t.id === h)) setTabState(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const setTab = (t: Tab) => {
    setTabState(t);
    history.replaceState(null, "", `#${t}`);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };
  return (
    <>
      <PageHeader title="Sistema" desc="Conexão com a TV, informações técnicas e comandos avançados." />
      <div className="no-scrollbar mb-4 flex gap-1 overflow-x-auto border-b border-line">
        {TABS.map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className={cn("-mb-px whitespace-nowrap border-b-2 px-3 py-2 text-sm", tab === t.id ? "border-accent text-fg" : "border-transparent text-muted hover:text-fg")}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === "conexao" && <Connection />}
      {tab === "info" && <Info />}
      {tab === "console" && <Console />}
      {tab === "log" && <Log />}
    </>
  );
}

type Cfg = { ip: string; mac: string; name: string; paired: boolean };
type Found = { ip: string; name: string };

function Connection() {
  const cfg = useFetch<Cfg>("/api/tv/config");
  if (!cfg.data) return cfg.error ? <Empty>{cfg.error}</Empty> : <Spinner />;
  return <ConnectionForm initial={cfg.data} />;
}

function ConnectionForm({ initial }: { initial: Cfg }) {
  const { state, notify } = useTv();
  const [form, setForm] = useState<Cfg>(initial);
  const [found, setFound] = useState<Found[] | null>(null);
  const [scanning, setScanning] = useState(false);

  const save = async (patch: Partial<Cfg> & { forgetPairing?: boolean }, ok: string) => {
    try {
      const r = await apiFetch<Cfg>("/api/tv/config", { method: "PUT", json: patch });
      setForm(r);
      notify(ok);
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title="TV configurada" desc={state ? `Estado: ${state.status}${state.error ? ` (${state.error})` : ""}` : undefined}>
        {(
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); save({ ip: form.ip, mac: form.mac, name: form.name }, "Configuração salva"); }}>
            <label className="block"><Label>Nome</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block"><Label>IP</Label><Input value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} className="font-mono" /></label>
              <label className="block"><Label hint="para ligar pela rede">MAC</Label><Input value={form.mac} onChange={(e) => setForm({ ...form, mac: e.target.value })} className="font-mono" /></label>
            </div>
            <p className="text-xs text-dim">
              Pareamento: {form.paired ? "salvo neste computador" : "ainda não pareado"}. Dica: reserve o IP da TV no roteador (DHCP fixo) para ele não mudar.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" variant="primary">Salvar</Button>
              <Button type="button" action={async () => { try { await apiFetch("/api/tv/connect", { method: "POST" }); notify("Conectado"); } catch (e) { notify((e as Error).message, "error"); } }}>
                <RefreshCw className="h-4 w-4" /> Reconectar
              </Button>
              <Button type="button" variant="danger" action={async () => {
                if (confirm("Esquecer o pareamento? A TV vai pedir para aceitar de novo.")) await save({ forgetPairing: true }, "Pareamento removido; aceite o pedido na TV");
              }}>
                <Unplug className="h-4 w-4" /> Parear de novo
              </Button>
            </div>
          </form>
        )}
      </Section>

      <Section title="Procurar TVs na rede" desc="Busca por SSDP, o anúncio que as TVs LG fazem na rede.">
        <Button disabled={scanning} onClick={async () => {
          setScanning(true);
          try { setFound(await apiFetch<Found[]>("/api/tv/discover")); } catch (e) { notify((e as Error).message, "error"); }
          setScanning(false);
        }}>
          {scanning ? <Spinner /> : <Radar className="h-4 w-4" />} {scanning ? "Procurando..." : "Procurar"}
        </Button>
        {found && (
          <div className="mt-3 space-y-2">
            {found.length === 0 ? <Empty>Nenhuma TV LG respondeu. Ela está ligada?</Empty> : found.map((f) => (
              <div key={f.ip} className="flex items-center justify-between rounded-md border border-line px-3 py-2">
                <div>
                  <div className="text-sm">{f.name}</div>
                  <div className="font-mono text-xs text-dim">{f.ip}</div>
                </div>
                {f.ip === form?.ip ? <span className="text-xs text-accent">em uso</span> : (
                  <Button size="sm" onClick={() => save({ ip: f.ip }, `Usando ${f.ip}`)}>Usar esta</Button>
                )}
              </div>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

type InfoData = Record<string, unknown> & { apps?: Array<{ id: string; title: string; version?: string }> | { error: string }; services?: Array<{ name: string; version: number }> | { error: string } };

function Info() {
  const info = useFetch<InfoData>("/api/tv/info");
  if (info.loading && !info.data) return <Spinner />;
  if (info.error) return <Empty>{info.error}</Empty>;
  const d = info.data!;
  const sw = d.software as Record<string, string> | undefined;
  const sys = d.system as Record<string, unknown> | undefined;
  const rows: Array<[string, unknown]> = [
    ["Modelo", sys?.modelName],
    ["Sintonizador", sys?.receiverType],
    ["Sistema", sw?.product_name],
    ["Firmware", sw?.major_ver && `${sw.major_ver}.${sw.minor_ver}`],
    ["Plataforma", sw?.model_name],
    ["País", sw?.country],
    ["Device ID", sw?.device_id],
    ["Saída de som", (d.sound as Record<string, unknown>)?.soundOutput],
    ["Energia", (d.power as Record<string, unknown>)?.state ?? (d.power as Record<string, unknown>)?.error],
  ];
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Section title="TV" actions={<Button size="sm" variant="ghost" action={info.reload}><RefreshCw className="h-4 w-4" /></Button>}>
        <dl className="divide-y divide-line">
          {rows.filter(([, v]) => v !== undefined && v !== "").map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2 text-sm">
              <dt className="text-muted">{k}</dt>
              <dd className="truncate text-right font-mono text-xs">{String(v)}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <Section title="Serviços da API" desc="O que este firmware expõe pelo protocolo SSAP.">
        {Array.isArray(d.services) ? (
          <div className="flex max-h-72 flex-wrap gap-1.5 overflow-y-auto">
            {d.services.map((s) => <span key={s.name} className="rounded border border-line px-2 py-0.5 font-mono text-[11px] text-muted">{s.name} v{s.version}</span>)}
          </div>
        ) : <p className="text-sm text-muted">Indisponível.</p>}
      </Section>
      <Section className="lg:col-span-2" title="Apps instalados" desc={Array.isArray(d.apps) ? `${d.apps.length} apps` : undefined}>
        {Array.isArray(d.apps) ? (
          <div className="max-h-96 overflow-y-auto rounded-md border border-line">
            <table className="w-full text-sm">
              <thead className="sticky top-0 bg-raised text-left text-xs text-muted"><tr><th className="px-3 py-2 font-medium">Nome</th><th className="px-3 py-2 font-medium">ID</th><th className="px-3 py-2 font-medium">Versão</th></tr></thead>
              <tbody className="divide-y divide-line">
                {d.apps.map((a) => <tr key={a.id}><td className="px-3 py-1.5">{a.title}</td><td className="px-3 py-1.5 font-mono text-xs text-muted">{a.id}</td><td className="px-3 py-1.5 font-mono text-xs text-dim">{a.version}</td></tr>)}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-muted">Indisponível.</p>}
      </Section>
    </div>
  );
}

const PRESETS: Array<[string, string, string?]> = [
  ["Info do sistema", "ssap://system/getSystemInfo"],
  ["Versão do software", "ssap://com.webos.service.update/getCurrentSWInformation"],
  ["Volume", "ssap://audio/getVolume"],
  ["App em primeiro plano", "ssap://com.webos.applicationManager/getForegroundAppInfo"],
  ["Apps rodando", "ssap://com.webos.applicationManager/listApps"],
  ["Canal atual", "ssap://tv/getCurrentChannel"],
  ["Programa atual", "ssap://tv/getChannelProgramInfo"],
  ["Entradas", "ssap://tv/getExternalInputList"],
  ["Serviços", "ssap://api/getServiceList"],
  ["Estado de energia", "ssap://com.webos.service.tvpower/power/getPowerState"],
  ["Aviso", "ssap://system.notifications/createToast", '{"message": "Olá"}'],
  ["Volume 15", "ssap://audio/setVolume", '{"volume": 15}'],
];

function Console() {
  const [uri, setUri] = useState("ssap://system/getSystemInfo");
  const [payload, setPayload] = useState("");
  const [out, setOut] = useState<{ ok: boolean; text: string; ms?: number } | null>(null);
  const [history, setHistory] = useState<string[]>([]);

  const send = async () => {
    let p: unknown;
    if (payload.trim()) {
      try { p = JSON.parse(payload); } catch { setOut({ ok: false, text: "Payload não é um JSON válido" }); return; }
    }
    try {
      const r = await apiFetch<{ result: unknown; ms: number }>("/api/tv/request", { json: { uri: uri.trim(), payload: p } });
      setOut({ ok: true, text: JSON.stringify(r.result, null, 2), ms: r.ms });
      setHistory((h) => [uri.trim(), ...h.filter((x) => x !== uri.trim())].slice(0, 12));
    } catch (e) {
      setOut({ ok: false, text: (e as Error).message });
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_280px]">
      <Section title="Requisição" desc="Envia qualquer URI do protocolo SSAP direto para a TV.">
        <div className="space-y-3">
          <label className="block"><Label>URI</Label><Input value={uri} onChange={(e) => setUri(e.target.value)} className="font-mono" onKeyDown={(e) => e.key === "Enter" && send()} /></label>
          <label className="block"><Label hint="JSON, opcional">Payload</Label><Textarea rows={4} value={payload} onChange={(e) => setPayload(e.target.value)} className="font-mono text-xs" placeholder="{}" /></label>
          <Button variant="primary" action={send}><Send className="h-4 w-4" /> Enviar</Button>
          {out && (
            <div>
              <div className={cn("mb-1 text-xs", out.ok ? "text-ok" : "text-bad")}>{out.ok ? `OK em ${out.ms} ms` : "Erro"}</div>
              <pre className="max-h-[50vh] overflow-auto rounded-md border border-line bg-bg p-3 font-mono text-xs leading-relaxed">{out.text}</pre>
            </div>
          )}
        </div>
      </Section>
      <div className="space-y-4">
        <Section title="Exemplos">
          <div className="space-y-1">
            {PRESETS.map(([label, u, p]) => (
              <button key={label} onClick={() => { setUri(u); setPayload(p ?? ""); }} className="block w-full rounded px-2 py-1.5 text-left text-sm text-muted hover:bg-raised hover:text-fg">{label}</button>
            ))}
          </div>
        </Section>
        {history.length > 0 && (
          <Section title="Histórico">
            <div className="space-y-1">
              {history.map((h) => <button key={h} onClick={() => setUri(h)} className="block w-full truncate rounded px-2 py-1 text-left font-mono text-[11px] text-muted hover:bg-raised hover:text-fg">{h}</button>)}
            </div>
          </Section>
        )}
      </div>
    </div>
  );
}

function Log() {
  const { logs } = useTv();
  const end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [logs.length]);
  return (
    <Section title="Registro de eventos" desc="Conexões, automações e erros desde que o servidor iniciou.">
      {logs.length === 0 ? <Empty>Nada registrado ainda.</Empty> : (
        <div className="max-h-[65vh] overflow-y-auto rounded-md border border-line bg-bg p-2 font-mono text-xs">
          {logs.map((l, i) => (
            <div key={i} className="flex gap-3 px-1 py-0.5">
              <span className="shrink-0 text-dim">{new Date(l.t).toLocaleTimeString("pt-BR")}</span>
              <span className={cn("shrink-0 w-10", l.level === "error" ? "text-bad" : l.level === "warn" ? "text-warn" : "text-ok")}>{l.level}</span>
              <span className="break-all text-fg">{l.msg}</span>
            </div>
          ))}
          <div ref={end} />
        </div>
      )}
    </Section>
  );
}
