"use client";

import { CheckCircle2, CircleAlert, ExternalLink, Globe2, Lock, Router, Server } from "lucide-react";
import { Button, Empty, PageHeader, Section, Spinner } from "@/components/ui";
import { cn } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Info = {
  remoteUrl: string | null;
  configured: boolean;
  servedBy: "vercel" | "casa";
  bridge: { publishedAt: number; ageSec: number } | null;
  qr: string | null;
};
type Bridge = { mode: "local" | "remote"; online?: boolean; latencyMs?: number };

const ago = (s: number) => (s < 90 ? `${s} s` : s < 5400 ? `${Math.round(s / 60)} min` : `${Math.round(s / 3600)} h`);

export default function RemoteAccessPage() {
  const info = useFetch<Info>("/api/remote-info");
  const bridge = useFetch<Bridge>("/api/bridge");
  const i = info.data;
  // a ponte renova o endereço a cada 5 min: mais de 7 min sem renovar = casa fora do ar
  const fresh = i?.bridge ? i.bridge.ageSec < 7 * 60 : false;
  const remoteView = bridge.data?.mode === "remote";

  return (
    <>
      <PageHeader
        title="Acesso remoto"
        desc="Controle a TV de qualquer lugar pelo site na Vercel. O site conversa com este computador por um túnel seguro."
        actions={i?.remoteUrl && !remoteView ? (
          <a href={i.remoteUrl} target="_blank" rel="noreferrer"><Button size="sm"><ExternalLink className="h-4 w-4" /> Abrir o site</Button></a>
        ) : undefined}
      />
      {!i ? (info.error ? <Empty>{info.error}</Empty> : <Spinner />) : (
        <div className="grid gap-4 xl:grid-cols-[1fr_340px]">
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatusCard icon={Globe2} label="Site na Vercel" ok={Boolean(i.remoteUrl)} value={i.remoteUrl ? i.remoteUrl.replace("https://", "") : "não configurado"} />
              <StatusCard icon={Router} label="Ponte (túnel)" ok={fresh} value={i.bridge ? (fresh ? `renovada há ${ago(i.bridge.ageSec)}` : `parada há ${ago(i.bridge.ageSec)}`) : "desligada"} />
              <StatusCard
                icon={Server}
                label="Você está usando"
                ok
                value={remoteView ? `o site, via ponte${bridge.data?.latencyMs ? ` (${bridge.data.latencyMs} ms)` : ""}` : "a rede de casa"}
              />
            </div>

            <Section title="Como funciona">
              <ol className="space-y-3 text-sm">
                <Step n={1} title="Neste computador, deixe rodando">
                  <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-xs">npm run casa</code> sobe o servidor e a ponte juntos.
                  A ponte abre um túnel do Cloudflare e guarda o endereço, criptografado, no armazenamento privado da Vercel.
                </Step>
                <Step n={2} title="De qualquer lugar, abra o site">
                  {i.remoteUrl ? <a className="text-accent" href={i.remoteUrl} target="_blank" rel="noreferrer">{i.remoteUrl}</a> : "o endereço do projeto na Vercel"} e entre com o código de acesso.
                  O código está no arquivo <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-xs">data/codigo-acesso-vercel.txt</code> deste computador.
                </Step>
                <Step n={3} title="Pronto">
                  Cada comando vai do site para este computador pelo túnel, e daqui para a TV pela rede de casa.
                </Step>
              </ol>
            </Section>

            <Section title="Segurança">
              <ul className="space-y-2 text-sm text-muted">
                <li className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> O site exige o código de acesso; sem ele nenhuma rota da TV responde.</li>
                <li className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> Pelo túnel, este computador só aceita pedidos que trazem o segredo da ponte (o site na Vercel). Quem achar o endereço do túnel recebe 401.</li>
                <li className="flex gap-2"><Lock className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> O endereço do túnel fica criptografado (AES-256-GCM) num armazenamento privado.</li>
                <li className="flex gap-2"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warn" /> Pela internet o estado da TV atualiza a cada 2 s (em casa é instantâneo) e uploads de arquivo ficam limitados a 4,5 MB.</li>
              </ul>
            </Section>
          </div>

          {i.qr && (
            <Section title="Abrir no celular" desc="Funciona fora de casa, no 4G.">
              <div className="overflow-hidden rounded-md bg-white p-2" dangerouslySetInnerHTML={{ __html: i.qr }} />
              <p className="mt-2 break-all font-mono text-xs text-muted">{i.remoteUrl}/controle</p>
            </Section>
          )}
        </div>
      )}
    </>
  );
}

function StatusCard({ icon: Icon, label, value, ok }: { icon: typeof Globe2; label: string; value: string; ok: boolean }) {
  return (
    <div className="rounded-lg border border-line bg-surface p-4">
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="flex items-center gap-1.5"><Icon className="h-3.5 w-3.5" /> {label}</span>
        {ok ? <CheckCircle2 className="h-4 w-4 text-ok" /> : <CircleAlert className="h-4 w-4 text-warn" />}
      </div>
      <div className={cn("mt-2 truncate text-sm font-medium", !ok && "text-warn")}>{value}</div>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full border border-line font-mono text-xs text-muted">{n}</span>
      <div>
        <div className="font-medium">{title}</div>
        <div className="mt-0.5 leading-relaxed text-muted">{children}</div>
      </div>
    </li>
  );
}
