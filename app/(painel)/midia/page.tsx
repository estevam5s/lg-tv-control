"use client";

import { useRef, useState } from "react";
import { Film, Globe, ImageIcon, Music, Trash2, Tv, Upload, MonitorPlay } from "lucide-react";
import { useTv } from "@/components/tv-provider";
import { Button, Empty, Input, PageHeader, Section, Spinner } from "@/components/ui";
import { apiFetch } from "@/lib/client";
import { useFetch } from "@/lib/use-fetch";

type Media = { id: string; name: string; mime: string; size: number; createdAt: number };

const fmtSize = (b: number) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.ceil(b / 1e3)} KB`);

export default function MediaPage() {
  const { notify } = useTv();
  const media = useFetch<Media[]>("/api/media");
  const [yt, setYt] = useState("");
  const [url, setUrl] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const cast = async (json: unknown, ok: string) => {
    try {
      await apiFetch("/api/tv/cast", { json });
      notify(ok);
      return true;
    } catch (e) {
      notify((e as Error).message, "error");
      return false;
    }
  };

  // upload com XHR para ter barra de progresso
  const upload = (file: File) =>
    new Promise<void>((resolve) => {
      const fd = new FormData();
      fd.append("file", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/media");
      xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
      xhr.onload = () => {
        setProgress(null);
        if (xhr.status >= 200 && xhr.status < 300) {
          notify(`${file.name} adicionado`);
          media.reload();
        } else {
          notify(JSON.parse(xhr.responseText || "{}").error ?? "Falha no envio", "error");
        }
        resolve();
      };
      xhr.onerror = () => {
        setProgress(null);
        notify("Falha no envio", "error");
        resolve();
      };
      xhr.send(fd);
    });

  return (
    <>
      <PageHeader title="Transmitir" desc="Mande vídeos do YouTube, páginas da web ou arquivos deste computador para a TV." />
      <div className="grid gap-4 lg:grid-cols-2">
        <Section id="youtube" title="YouTube" desc="Cole o link do vídeo. Abre direto no app do YouTube da TV.">
          <form className="flex gap-2" onSubmit={async (e) => { e.preventDefault(); if (await cast({ kind: "youtube", url: yt }, "Abrindo no YouTube")) setYt(""); }}>
            <Input value={yt} onChange={(e) => setYt(e.target.value)} placeholder="https://youtube.com/watch?v=..." />
            <Button type="submit" variant="primary" disabled={!yt.trim()}><MonitorPlay className="h-4 w-4" /> Tocar</Button>
          </form>
        </Section>

        <Section id="web" title="Página da web" desc="Abre o endereço no navegador da TV.">
          <form className="flex gap-2" onSubmit={async (e) => {
            e.preventDefault();
            const u = /^https?:\/\//.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
            if (await cast({ kind: "url", url: u }, "Abrindo no navegador da TV")) setUrl("");
          }}>
            <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="exemplo.com.br" />
            <Button type="submit" variant="primary" disabled={!url.trim()}><Globe className="h-4 w-4" /> Abrir</Button>
          </form>
        </Section>

        <Section
          id="arquivos"
          className="lg:col-span-2"
          title="Arquivos deste computador"
          desc="Vídeo, música ou foto. O arquivo fica guardado aqui e a TV toca pela rede."
          actions={
            <>
              <input ref={fileRef} type="file" accept="video/*,audio/*,image/*" multiple hidden onChange={async (e) => {
                for (const f of Array.from(e.target.files ?? [])) await upload(f);
                e.target.value = "";
              }} />
              <Button size="sm" variant="primary" disabled={progress !== null} onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" /> {progress !== null ? `${progress}%` : "Adicionar"}
              </Button>
            </>
          }
        >
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={async (e) => {
              e.preventDefault();
              for (const f of Array.from(e.dataTransfer.files)) await upload(f);
            }}
          >
            {progress !== null && (
              <div className="mb-3 h-1 overflow-hidden rounded bg-raised"><div className="h-full bg-accent transition-all" style={{ width: `${progress}%` }} /></div>
            )}
            {media.loading && !media.data ? <Spinner /> : !media.data?.length ? (
              <Empty>Arraste arquivos para cá ou clique em Adicionar. Formatos que a TV costuma tocar: MP4 (H.264), MKV, MP3, JPG, PNG.</Empty>
            ) : (
              <div className="divide-y divide-line rounded-md border border-line">
                {media.data.map((m) => {
                  const Icon = m.mime.startsWith("video") ? Film : m.mime.startsWith("audio") ? Music : ImageIcon;
                  return (
                    <div key={m.id} className="flex flex-wrap items-center gap-3 px-3 py-2.5">
                      <Icon className="h-4 w-4 shrink-0 text-muted" />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm">{m.name}</div>
                        <div className="text-xs text-dim">{fmtSize(m.size)} · {m.mime}</div>
                      </div>
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="primary" action={() => cast({ kind: "media", id: m.id }, `Tocando ${m.name}`)}><Tv className="h-4 w-4" /> Na TV</Button>
                        <Button size="sm" title="Abrir pelo navegador da TV (se o player não aceitar)" action={() => cast({ kind: "media", id: m.id, mode: "browser" }, "Abrindo no navegador da TV")}>
                          <Globe className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="ghost" title="Remover" action={async () => { await apiFetch(`/api/media/${m.id}`, { method: "DELETE" }); media.reload(); }}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Section>
      </div>
    </>
  );
}
