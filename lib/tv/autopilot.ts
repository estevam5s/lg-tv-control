import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import { tv, TvError } from "./connection";
import { live } from "./live";

/**
 * Piloto automático: a IA olha a tela da TV, escolhe UMA tecla, a tecla é apertada,
 * a tela é capturada de novo, e assim por diante até o objetivo ser cumprido.
 *
 * As travas de segurança ficam aqui no servidor, não só no prompt:
 * - só as teclas de navegação abaixo existem (números ficam de fora: nunca digita senha);
 * - OK é recusado quando o item focado bate na lista de bloqueio (restaurar, senha, firmware...);
 * - limite de passos e botão de parar.
 */

export const ALLOWED = ["UP", "DOWN", "LEFT", "RIGHT", "ENTER", "BACK", "EXIT", "HOME", "MENU", "QMENU", "INFO", "PLAY", "PAUSE"] as const;

const BLOCKED = [
  /redefin/i, /restaur/i, /inicializ/i, /reset/i, /f[áa]brica/i, /padr[õo]es? iniciais/i,
  /senha/i, /\bpin\b/i, /bloqueio/i, /seguran[çc]a/i,
  /atualiza[çc][ãa]o de software|verificar (por )?atualiza|atualizar agora|instalar atualiza/i,
  /concordar com tudo/i, /excluir|apagar|remover conta|sair da conta|logout/i, /formatar/i, /modo (de )?f[áa]brica|in-?start|ez-?adjust/i,
];

// segunda barreira: a descrição da tela fala em voltar ao padrão de fábrica (ex.: janela "Tem certeza?" do reset)
const DANGER_SCREEN = /(restaur|redefin|inicializ|reset)\w*[^.]{0,60}(padr|inicia|f[áa]brica|origina)/i;

const Step = z.object({
  observation: z.string().describe("O que aparece na tela agora, em uma frase"),
  focused_item: z.string().nullable().describe("Texto do item que está com o foco/seleção, exatamente como aparece; null se não houver"),
  action: z.enum(["press", "wait", "done", "give_up"]),
  button: z.enum(ALLOWED).nullable().describe("Tecla a apertar quando action=press"),
  reason: z.string().describe("Por que esta ação aproxima do objetivo"),
  summary: z.string().nullable().describe("Quando done ou give_up: o que foi feito ou por que não deu"),
});

export type PilotStep = {
  n: number;
  at: number;
  observation: string;
  focused: string | null;
  action: string;
  button: string | null;
  reason: string;
  blocked?: string;
  frame?: Buffer;
};

type PilotState = {
  status: "idle" | "running" | "done" | "failed" | "stopped";
  goal: string;
  maxSteps: number;
  steps: PilotStep[];
  summary: string | null;
  startedAt: number | null;
  stopRequested: boolean;
};

const g = globalThis as unknown as { __lgtvPilot?: PilotState };
const P: PilotState = (g.__lgtvPilot ??= { status: "idle", goal: "", maxSteps: 25, steps: [], summary: null, startedAt: null, stopRequested: false });

export function pilotEnabled() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

export function pilotState() {
  return {
    status: P.status,
    goal: P.goal,
    maxSteps: P.maxSteps,
    summary: P.summary,
    startedAt: P.startedAt,
    enabled: pilotEnabled(),
    steps: P.steps.map(({ frame, ...s }) => ({ ...s, hasFrame: Boolean(frame) })),
  };
}

export function pilotFrame(n: number) {
  return P.steps.find((s) => s.n === n)?.frame ?? null;
}

export function stopPilot() {
  if (P.status === "running") P.stopRequested = true;
}

const SYSTEM = `Você opera uma TV LG webOS 3.5 (menus em português do Brasil) só com as teclas do controle remoto.
A cada vez você recebe: o objetivo, o histórico dos passos e uma captura da tela atual.
Escolha UMA ação por vez.

Como a TV se comporta:
- MENU abre o menu rápido na lateral direita; o último ícone (⋮) é "Todas as Configurações".
- Nas configurações, a coluna da esquerda tem as categorias (Imagem, Som, Canais, Rede, Geral, Segurança, Acessibilidade); RIGHT entra na categoria.
- O item com foco aparece destacado em rosa/magenta.
- Telas novas demoram a carregar e a TV ignora teclas enquanto isso: se a tela estiver carregando ou vazia, use action=wait.
- Interruptores (toggle) e caixas de seleção mudam com ENTER. Caixas sem foco aparecem cinza mesmo marcadas: confira o estado com o foco nelas.
- EXIT fecha as configurações; BACK volta um nível.

Regras obrigatórias:
- Nunca restaure padrões, nunca digite senha/PIN, nunca atualize firmware, nunca aceite "Concordar com tudo", nunca exclua conta ou dados, nunca entre em menus de fábrica.
- Se o objetivo exigir algo assim, use give_up e explique.
- Informe sempre focused_item com o texto do item em foco.
- Quando o objetivo estiver cumprido e conferido na tela, use done com um resumo. Depois de concluir, feche as configurações com EXIT antes do done, se elas estiverem abertas.
- Seja econômico: não navegue por menus que não tenham a ver com o objetivo.`;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function freshFrame(afterSeq: number) {
  const f = await live.next(afterSeq, 9000);
  if (!f) throw new TvError(live.error ?? "Sem imagem da TV");
  return f;
}

export async function startPilot(goal: string, maxSteps = 25) {
  if (!pilotEnabled()) throw new TvError("Configure ANTHROPIC_API_KEY no .env.local para usar o piloto automático", 412);
  if (P.status === "running") throw new TvError("O piloto já está rodando", 409);
  if (tv.state.status !== "connected") throw new TvError("TV desconectada", 503);
  const g2 = goal.trim().slice(0, 400);
  if (!g2) throw new TvError("Descreva o objetivo", 400);

  Object.assign(P, { status: "running", goal: g2, maxSteps: Math.max(3, Math.min(60, maxSteps)), steps: [], summary: null, startedAt: Date.now(), stopRequested: false });
  tv.log("info", `Piloto automático: "${g2}"`);
  run().catch((e) => {
    P.status = "failed";
    P.summary = (e as Error).message;
    tv.log("error", `Piloto automático: ${(e as Error).message}`);
  });
}

async function run() {
  const client = new Anthropic();
  let frame = await freshFrame(live.latest?.seq ?? 0);

  for (let n = 1; n <= P.maxSteps; n++) {
    if (P.stopRequested) {
      P.status = "stopped";
      P.summary = "Parado por você.";
      tv.log("warn", "Piloto automático parado");
      return;
    }
    const history = P.steps.map((s) => `${s.n}. ${s.action}${s.button ? ` ${s.button}` : ""} (foco: ${s.focused ?? "-"})${s.blocked ? ` RECUSADO: ${s.blocked}` : ""}`).join("\n");
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      max_tokens: 3000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(Step) },
      system: SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: `Objetivo: ${P.goal}\nPasso ${n} de no máximo ${P.maxSteps}.\nHistórico:\n${history || "(nenhum passo ainda)"}` },
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: frame.buf.toString("base64") } },
          ],
        },
      ],
    });
    if (response.stop_reason === "refusal") throw new TvError("O modelo recusou continuar");
    const d = response.parsed_output;
    if (!d) throw new TvError("Resposta do modelo veio incompleta");

    const step: PilotStep = { n, at: Date.now(), observation: d.observation, focused: d.focused_item, action: d.action, button: d.button, reason: d.reason, frame: frame.buf };
    P.steps.push(step);

    if (d.action === "done" || d.action === "give_up") {
      P.status = d.action === "done" ? "done" : "failed";
      P.summary = d.summary ?? d.reason;
      tv.log(d.action === "done" ? "info" : "warn", `Piloto automático: ${P.summary}`);
      return;
    }
    if (d.action === "wait") {
      await sleep(1500);
      frame = await freshFrame(frame.seq);
      continue;
    }
    if (!d.button || !ALLOWED.includes(d.button)) {
      step.blocked = "tecla não permitida";
      frame = await freshFrame(frame.seq);
      continue;
    }
    // trava: OK num item perigoso é recusado aqui, não importa o que o modelo decidiu
    const badItem = d.focused_item && BLOCKED.some((re) => re.test(d.focused_item!));
    const badScreen = DANGER_SCREEN.test(d.observation);
    if (d.button === "ENTER" && (badItem || badScreen)) {
      step.blocked = badItem ? `OK em "${d.focused_item}" é proibido` : "a tela parece uma confirmação de restaurar padrões";
      P.status = "failed";
      P.summary = `Parei por segurança: o próximo passo seria confirmar ${badItem ? `"${d.focused_item}"` : "uma restauração de padrões"}.`;
      tv.log("warn", `Piloto automático: ${P.summary}`);
      return;
    }
    await tv.button(d.button);
    await sleep(d.button === "ENTER" || d.button === "MENU" ? 1600 : 900);
    frame = await freshFrame(frame.seq);
  }
  P.status = "failed";
  P.summary = `Chegou ao limite de ${P.maxSteps} passos sem concluir.`;
  tv.log("warn", `Piloto automático: ${P.summary}`);
}
