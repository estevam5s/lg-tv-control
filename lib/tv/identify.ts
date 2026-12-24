import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { tv, TvError } from "./connection";
import { live } from "./live";

const Result = z.object({
  identified: z.boolean().describe("true se foi possível reconhecer a obra com razoável certeza"),
  title: z.string().nullable().describe("Título em português do Brasil, se existir; senão o original"),
  original_title: z.string().nullable(),
  kind: z.enum(["filme", "serie", "anime", "desenho", "documentario", "tv_aberta", "esporte", "noticias", "video_internet", "jogo", "menu", "outro"]),
  year: z.number().int().nullable(),
  season_episode: z.string().nullable().describe("Ex.: T2 E5, apenas se der para saber"),
  confidence: z.enum(["alta", "media", "baixa"]),
  scene: z.string().describe("Uma frase curta, em pt-BR, sobre o que acontece na cena"),
  synopsis: z.string().nullable().describe("Sinopse curta da obra em pt-BR, até 2 frases, sem spoilers"),
});

export type Watching = z.infer<typeof Result> & { appId?: string; at: number };

const SYSTEM = `Você recebe uma captura da tela de uma TV e o nome do app que está aberto.
Diga qual filme, série, programa ou vídeo está passando.
- Use pistas da imagem: estilo de animação, cenário, figurino, logotipos, legendas, textos na tela, interface do app.
- Reconheça a obra, não pessoas: não nomeie atores ou pessoas reais a partir do rosto.
- Se não tiver certeza, marque identified=false ou confidence=baixa. Não invente.
- Se a tela for um menu, catálogo ou tela inicial, use kind=menu e diga o que aparece em destaque.
Responda em português do Brasil.`;

let inflight: Promise<Watching> | null = null;

export function identifyEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export function identifyNow(): Promise<Watching> {
  inflight ??= run().finally(() => {
    inflight = null;
  });
  return inflight;
}

async function run(): Promise<Watching> {
  if (!identifyEnabled()) {
    throw new TvError("Configure ANTHROPIC_API_KEY no .env.local para identificar o que está passando", 412);
  }
  // usa um quadro recente do espelho; se não houver, captura um agora
  let frame = live.latest && Date.now() - live.latest.t < 4000 ? live.latest : null;
  if (!frame) frame = await live.next(live.latest?.seq ?? 0, 9000);
  if (!frame) throw new TvError(live.error ?? "Não consegui capturar a tela da TV");

  const appId = tv.state.foregroundApp?.appId;
  const client = new Anthropic();
  const response = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 4000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(Result) },
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data: frame.buf.toString("base64") } },
          { type: "text", text: `App aberto na TV: ${appId ?? "desconhecido"}` },
        ],
      },
    ],
  });

  if (response.stop_reason === "refusal") throw new TvError("O modelo não quis analisar esta imagem");
  if (!response.parsed_output) throw new TvError("Resposta do modelo veio incompleta");
  const watching: Watching = { ...response.parsed_output, appId, at: Date.now() };
  tv.setWatching(watching);
  tv.log("info", watching.identified ? `Identificado: ${watching.title}` : "Não deu para identificar o que está passando");
  return watching;
}
