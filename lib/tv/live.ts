import { tv } from "./connection";

// A TV grava todas as capturas no mesmo arquivo, então capturas paralelas devolvem a mesma foto.
const WORKERS = Number(process.env.LIVE_WORKERS || 1);

export type Frame = { buf: Buffer; seq: number; t: number; ms: number };

/**
 * Espelho da tela da TV. A TV só sabe tirar fotos (executeOneShot, ~1 s cada), então capturamos
 * em sequência enquanto houver alguém assistindo e guardamos o quadro mais recente.
 * Sem espectadores por 6 s, o loop para e a TV não é mais incomodada.
 */
class LiveMirror {
  latest: Frame | null = null;
  private seq = 0;
  private demandUntil = 0;
  private workers = 0;
  private waiters = new Set<() => void>();
  fps = 0;
  private stamps: number[] = [];
  error: string | null = null;

  /** Marca que alguém está assistindo e garante que as capturas estão rodando. */
  touch() {
    this.demandUntil = Date.now() + 6000;
    while (this.workers < WORKERS) this.startWorker(this.workers);
  }

  private startWorker(slot: number) {
    this.workers++;
    (async () => {
      // desencontra os dois trabalhadores para os quadros chegarem espaçados
      if (slot === 1) await sleep(450);
      while (Date.now() < this.demandUntil) {
        const started = Date.now();
        try {
          const r = await tv.request<{ imageUri?: string }>(
            "ssap://tv/executeOneShot",
            { path: `/tmp/lgtv-live-${slot}.jpg`, method: "DISPLAY", format: "JPG" },
            8000,
          );
          if (!r.imageUri) throw new Error("A TV não devolveu a imagem");
          const buf = await downloadJpeg(r.imageUri);
          this.push(buf, Date.now() - started);
          this.error = null;
        } catch (e) {
          this.error = (e as Error).message;
          await sleep(1500);
        }
      }
      this.workers--;
    })();
  }

  private push(buf: Buffer, ms: number) {
    // quadro idêntico ao anterior (imagem parada ou captura repetida): não conta como novo
    if (this.latest && this.latest.buf.equals(buf)) return;
    const t = Date.now();
    this.latest = { buf, seq: ++this.seq, t, ms };
    this.stamps = [...this.stamps.filter((s) => t - s < 5000), t];
    this.fps = this.stamps.length / 5;
    for (const w of this.waiters) w();
    this.waiters.clear();
  }

  /** Long-poll: devolve o primeiro quadro mais novo que `after`, ou o atual depois do timeout. */
  async next(after: number, timeoutMs = 5000): Promise<Frame | null> {
    this.touch();
    if (this.latest && this.latest.seq > after) return this.latest;
    await new Promise<void>((resolve) => {
      const done = () => { clearTimeout(t); resolve(); };
      const t = setTimeout(() => { this.waiters.delete(done); resolve(); }, timeoutMs);
      this.waiters.add(done);
    });
    return this.latest;
  }
}

/**
 * A TV às vezes devolve o endereço antes de terminar de gravar o arquivo: vem vazio ou cortado.
 * Só aceitamos um JPEG completo (começa em FFD8 e termina em FFD9).
 */
async function downloadJpeg(uri: string): Promise<Buffer> {
  for (let attempt = 0; attempt < 6; attempt++) {
    const res = await fetch(uri, { signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (res.ok) {
      const buf = Buffer.from(await res.arrayBuffer());
      const n = buf.length;
      if (n > 2000 && buf[0] === 0xff && buf[1] === 0xd8 && buf[n - 2] === 0xff && buf[n - 1] === 0xd9) return buf;
    }
    await sleep(120);
  }
  throw new Error("A TV devolveu a captura incompleta");
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

const g = globalThis as unknown as { __lgtvLive?: LiveMirror };
export const live: LiveMirror = g.__lgtvLive ?? (g.__lgtvLive = new LiveMirror());
