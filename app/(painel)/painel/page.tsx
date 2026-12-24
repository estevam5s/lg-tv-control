"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, Minus, MonitorOff, Moon, Play, Plus, Power, RefreshCw, Volume2, VolumeX } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { useApps, useAppNames } from "@/components/use-apps";
import { Button, Empty, PageHeader, Section, Select, Spinner } from "@/components/ui";
import { apiFetch, cn, iconUrl } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Input = { id: string; label: string; connected: boolean; appId?: string };
type Macro = { id: string; name: string };

export default function Dashboard() {
  const { state } = useTv();
  const on = state?.status === "connected";

  return (
    <>
      <PageHeader title="Painel" desc="O que está passando, volume, entradas e atalhos." />
      {!state ? (
        <Spinner />
      ) : on ? (
        <div className="grid gap-4 lg:grid-cols-3">
          <NowPlaying />
          <VolumeCard />
          <QuickApps />
          <InputsCard />
          <MacrosCard />
          <SleepCard />
        </div>
      ) : (
        <OfflineCard />
      )}
    </>
  );
}

function OfflineCard() {
  const { state, power } = useTv();
  const pairing = state?.status === "pairing";
  return (
    <Section>
      <div className="flex flex-col items-start gap-4 py-4 sm:flex-row sm:items-center">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg border border-line bg-raised">
          <Power className="h-6 w-6 text-muted" />
        </div>
        <div className="flex-1">
          <h2 className="font-semibold">
            {pairing ? "Aceite o pedido de conexão na TV" : state?.status === "connecting" ? "Conectando na TV" : "A TV está desligada ou fora da rede"}
          </h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            {pairing
              ? "Apareceu um aviso na tela da TV. Use o controle remoto para permitir."
              : "O botão Ligar manda um sinal Wake-on-LAN. Para funcionar, deixe ativado na TV: Configurações › Geral › Ligar via Wi-Fi (ou Mobile TV On)."}
          </p>
          {state?.error && <p className="mt-2 font-mono text-xs text-dim">{state.error}</p>}
        </div>
        {!pairing && (
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => power("on")}>
              <Power className="h-4 w-4" /> Ligar
            </Button>
            <Button action={() => apiFetch("/api/tv/connect", { method: "POST" }).catch(() => {})}>
              <RefreshCw className="h-4 w-4" /> Tentar de novo
            </Button>
          </div>
        )}
      </div>
    </Section>
  );
}

function NowPlaying() {
  const { state, power, notify } = useTv();
  const apps = useApps();
  const names = useAppNames();
  const [shot, setShot] = useState<string>();
  const appId = state?.foregroundApp?.appId;
  const app = apps?.find((a) => a.id === appId);
  const live = appId === "com.webos.app.livetv";

  async function capture() {
    const r = await fetch("/api/tv/screenshot", { cache: "no-store" });
    if (!r.ok) {
      notify(((await r.json().catch(() => ({}))) as { error?: string }).error ?? "Falha na captura", "error");
      return;
    }
    if (shot) URL.revokeObjectURL(shot);
    setShot(URL.createObjectURL(await r.blob()));
  }

  return (
    <Section className="lg:col-span-2" title="Agora na TV" actions={
      <>
        <Button size="sm" action={capture}><Camera className="h-4 w-4" /> Capturar tela</Button>
        <Button size="sm" variant="ghost" onClick={() => power("screenOff")} title="Apaga só a tela; o som continua">
          <MonitorOff className="h-4 w-4" />
        </Button>
      </>
    }>
      <div className="flex items-center gap-4">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-lg border border-line" style={{ background: app?.bgColor || "var(--color-raised)" }}>
          {app?.icon ? <img src={iconUrl(app.icon)} alt="" className="h-full w-full object-cover" /> : <Play className="h-6 w-6 text-muted" />}
        </div>
        <div className="min-w-0">
          <div className="truncate text-lg font-semibold">{appId ? names[appId] ?? appId : "Tela inicial"}</div>
          <div className="truncate text-sm text-muted">
            {live && state?.channel ? `Canal ${state.channel.channelNumber} · ${state.channel.channelName}` : appId}
          </div>
          <div className="mt-1 text-xs text-dim">{state?.model ? `${state.model} · ${state.ip}` : state?.ip}</div>
        </div>
      </div>
      {shot && (
        <div className="mt-4">
          <img src={shot} alt="Captura da tela da TV" className="w-full rounded-md border border-line" />
          <p className="mt-1.5 text-xs text-dim">Conteúdo com proteção (Netflix, HDMI com HDCP) costuma aparecer preto.</p>
        </div>
      )}
    </Section>
  );
}

function VolumeCard() {
  const { state, call, button } = useTv();
  const [local, setLocal] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const vol = local ?? state?.volume ?? 0;

  const set = (v: number) => {
    setLocal(v);
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await call("ssap://audio/setVolume", { volume: v });
      setLocal(null);
    }, 120);
  };

  return (
    <Section title="Som" actions={
      <Button size="sm" variant={state?.muted ? "primary" : "default"} onClick={() => call("ssap://audio/setMute", { mute: !state?.muted })}>
        {state?.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
        {state?.muted ? "Mudo" : "Mutar"}
      </Button>
    }>
      <div className="flex items-baseline justify-between">
        <span className="font-mono text-4xl font-semibold tabular-nums">{vol}</span>
        <span className="text-xs text-dim">de 100</span>
      </div>
      <input type="range" min={0} max={100} value={vol} onChange={(e) => set(Number(e.target.value))} className="mt-3 w-full" aria-label="Volume" />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button onClick={() => button("VOLUMEDOWN")}><Minus className="h-4 w-4" /> Baixar</Button>
        <Button onClick={() => button("VOLUMEUP")}><Plus className="h-4 w-4" /> Aumentar</Button>
      </div>
      <SoundOutput />
    </Section>
  );
}

const OUTPUTS: Record<string, string> = {
  tv_speaker: "Alto-falantes da TV",
  external_optical: "Saída óptica",
  external_arc: "HDMI ARC",
  external_speaker: "Caixa externa",
  lineout: "Saída de linha",
  headphone: "Fone de ouvido",
  bt_soundbar: "Bluetooth",
  tv_external_speaker: "TV + óptica",
};

function SoundOutput() {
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

function QuickApps() {
  const apps = useApps();
  const { state, call } = useTv();
  const list = (apps ?? []).filter((a) => !a.systemApp).slice(0, 10);
  return (
    <Section className="lg:col-span-2" title="Apps" actions={<Link href="/apps" className="text-xs text-muted hover:text-fg">Ver todos</Link>}>
      {!apps ? <Spinner /> : list.length === 0 ? <Empty>Nenhum app encontrado.</Empty> : (
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {list.map((a) => (
            <button
              key={a.id}
              onClick={() => call("ssap://system.launcher/launch", { id: a.id }, `Abrindo ${a.title}`)}
              className={cn(
                "group flex flex-col items-center gap-2 rounded-md border p-2 text-center hover:bg-raised",
                state?.foregroundApp?.appId === a.id ? "border-accent/60" : "border-transparent",
              )}
            >
              <span className="aspect-[16/10] w-full overflow-hidden rounded" style={{ background: a.bgColor || "var(--color-raised)" }}>
                {a.icon && <img src={iconUrl(a.icon)} alt="" className="h-full w-full object-contain" loading="lazy" />}
              </span>
              <span className="w-full truncate text-xs text-muted group-hover:text-fg">{a.title}</span>
            </button>
          ))}
        </div>
      )}
    </Section>
  );
}

function InputsCard() {
  const { state, call } = useTv();
  const { data, loading } = useFetch<Input[]>("/api/tv/inputs");
  return (
    <Section title="Entradas">
      {loading && !data ? <Spinner /> : (
        <div className="space-y-1.5">
          <InputRow label="TV ao vivo" active={state?.foregroundApp?.appId === "com.webos.app.livetv"} onClick={() => call("ssap://system.launcher/launch", { id: "com.webos.app.livetv" })} />
          {data?.map((i) => (
            <InputRow key={i.id} label={i.label} sub={i.connected ? "conectado" : "sem sinal"} active={state?.foregroundApp?.appId === i.appId}
              onClick={() => call("ssap://tv/switchInput", { inputId: i.id }, `Mudando para ${i.label}`)} />
          ))}
        </div>
      )}
    </Section>
  );
}

function InputRow({ label, sub, active, onClick }: { label: string; sub?: string; active?: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm hover:bg-raised", active ? "border-accent/60 bg-accent/5" : "border-line")}>
      <span>{label}</span>
      <span className={cn("text-xs", active ? "text-accent" : "text-dim")}>{active ? "em uso" : sub}</span>
    </button>
  );
}

function MacrosCard() {
  const { notify } = useTv();
  const { data } = useFetch<Macro[]>("/api/macros");
  return (
    <Section className="lg:col-span-2" title="Automações" actions={<Link href="/automacoes" className="text-xs text-muted hover:text-fg">Editar</Link>}>
      {!data ? <Spinner /> : data.length === 0 ? <Empty>Crie automações na aba Automações.</Empty> : (
        <div className="flex flex-wrap gap-2">
          {data.map((m) => (
            <Button key={m.id} action={async () => {
              try {
                await apiFetch("/api/macros/run", { json: { id: m.id } });
                notify(`"${m.name}" concluída`);
              } catch (e) {
                notify((e as Error).message, "error");
              }
            }}>
              <Play className="h-3.5 w-3.5" /> {m.name}
            </Button>
          ))}
        </div>
      )}
    </Section>
  );
}

function SleepCard() {
  const { state, notify } = useTv();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const ends = state?.sleepTimerEndsAt;
  const left = ends ? Math.max(0, ends - now) : 0;
  const set = async (minutes: number | null) => {
    try {
      await apiFetch("/api/tv/sleep", { json: { minutes } });
      notify(minutes ? `Desliga em ${minutes} min` : "Timer cancelado");
    } catch (e) {
      notify((e as Error).message, "error");
    }
  };
  return (
    <Section title="Timer para desligar" actions={<Moon className="h-4 w-4 text-muted" />}>
      {ends ? (
        <div className="mb-3 flex items-baseline justify-between">
          <span className="font-mono text-3xl font-semibold tabular-nums">
            {Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}
          </span>
          <button onClick={() => set(null)} className="text-xs text-muted hover:text-fg">Cancelar</button>
        </div>
      ) : (
        <p className="mb-3 text-sm text-muted">Nenhum timer ativo.</p>
      )}
      <div className="grid grid-cols-4 gap-2">
        {[15, 30, 60, 90].map((m) => <Button key={m} size="sm" onClick={() => set(m)}>{m}m</Button>)}
      </div>
    </Section>
  );
}
