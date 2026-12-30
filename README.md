<div align="center">

<img src="public/brand/icone.svg" alt="Sala de Controle · TV LG" width="96" />

# Sala de Controle · TV LG

**Painel web para controlar uma TV LG webOS pela rede de casa e, pela Vercel, de qualquer lugar.**

Controle remoto, touchpad, teclado, apps, entradas e canais, espelho da tela ao vivo, transmissão de arquivos, automações agendadas, avisos na tela, tela inicial própria, piloto automático com IA e console SSAP. Testado na LG 43LJ551C-SB (webOS 3.5).

[Site](https://lg-tv-control.vercel.app) · [Painel](https://lg-tv-control.vercel.app/painel) · [Guia para agentes](AGENTS.md)

![Next.js](https://img.shields.io/badge/Next.js_16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React](https://img.shields.io/badge/React_19-20232A?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Claude](https://img.shields.io/badge/Claude_API-D97757?style=flat-square&logo=anthropic&logoColor=white)
![webOS](https://img.shields.io/badge/LG_webOS_SSAP-A50034?style=flat-square&logo=lg&logoColor=white)
![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)

</div>

> **Vai continuar o projeto (pessoa ou agente de IA)?** Leia o [`AGENTS.md`](AGENTS.md) antes da primeira mudança. O bloco `signed`
> do manifesto de pareamento (`lib/tv/manifest.ts`) não pode mudar: a assinatura da LG cobre ele.

---

## Sumário

1. [Em números](#em-números)
2. [Como funciona em 30 segundos](#como-funciona-em-30-segundos)
3. [Começar](#começar)
4. [Páginas](#páginas)
5. [Acesso remoto](#acesso-remoto)
6. [Recursos com IA](#recursos-com-ia)
7. [Ao vivo e Visual da TV](#ao-vivo-e-visual-da-tv)
8. [Como funciona por dentro](#como-funciona-por-dentro)
9. [Privacidade aplicada na TV](#privacidade-aplicada-na-tv)
10. [Limitações conhecidas](#limitações-conhecidas)
11. [Licença](#licença)

---

## Em números

| Item | Quantidade |
|---|---|
| Páginas do painel | 24 |
| Rotas de API | 36 |
| Grupos do menu | 4 (Controle, Conteúdo, Automação, Sistema) |
| Intervalo das automações | conferidas a cada 20 s com o servidor rodando |
| Estado em tempo real | SSE, com troca automática para consulta a cada 2 s |
| Linhas de código | ~6.700 em TypeScript |

---

## Como funciona em 30 segundos

1. O servidor abre uma conexão SSAP (WebSocket na porta 3000 da TV) e pareia uma vez com o manifesto assinado.
2. Botões, cursor e rolagem vão pelo socket de ponteiro; liga a TV por Wake-on-LAN e a acha na rede por SSDP.
3. O painel recebe volume, app e canal em tempo real e mostra tudo nas 24 páginas (ou pela busca ⌘K).
4. Fora de casa, a versão na Vercel repassa os comandos para o computador de casa que fala com a TV.

---

## Começar

```bash
npm install
npm run build
npm start          # http://localhost:4747 e http://<ip-deste-mac>:4747 no celular
npm run dev        # desenvolvimento, mesma porta
```

O servidor precisa ficar **na mesma rede da TV**.

### Primeira conexão

1. Abra o painel: a TV mostra um pedido de conexão. Aceite com o controle.
2. A chave de pareamento fica em `data/config.json` (fora do git). Para trocar de TV ou parear de novo: **Sistema → Conexão**.
3. Para ligar a TV pela rede (Wake-on-LAN), ative na TV **Configurações → Geral → Ligar via Wi-Fi** (ou "Mobile TV On")
   e reserve o IP da TV no roteador.

### No celular

`localhost` no celular é o próprio celular: use `http://<ip-do-mac>:4747/controle`. O painel mostra esse endereço e um
QR code em **Usar no celular**, no rodapé do menu. No celular o `/controle` vira um app de tela cheia com abas:
Controle (gestos ou direcional), Touchpad, Teclado, Tela (espelho ao vivo) e Apps. "Adicionar à tela de início"
instala como app.

### PIN (opcional)

Qualquer pessoa na rede abre o painel. Para exigir código, crie `.env.local` com `TV_PIN=1234`.

---

## Páginas

| Grupo | Página | O que faz |
|---|---|---|
| Controle | Painel (`/painel`) | O que está na TV agora, som, entradas e atalhos |
| | Controle remoto (`/controle`) | Direcional, touchpad, teclado e números |
| | Ao vivo (`/ao-vivo`) | Espelho da tela e "o que está passando" |
| | Som (`/som`) | Volume, saída de áudio, níveis, teto e mudança aos poucos |
| | Dormir (`/dormir`) | Timer, hora certa e som baixando até desligar |
| | Teclado do computador (`/atalhos`) | As teclas do Mac como controle remoto |
| Conteúdo | Favoritos (`/favoritos`) | Apps, entradas, canais e sites, abertos de 1 a 9 |
| | Apps (`/apps`) | Abrir e fechar os apps instalados |
| | Entradas e canais (`/canais`) | HDMI, TV ao vivo e lista de canais |
| | Transmitir (`/midia`) | YouTube, páginas da web e arquivos deste computador |
| | Capturas (`/capturas`) | Fotos da tela guardadas no navegador, uma a uma ou em sequência |
| Automação | Cenas (`/cenas`) | Nove rotinas prontas para rodar ou guardar |
| | Agenda (`/agenda`) | A semana inteira e o que roda a seguir |
| | Automações (`/automacoes`) | Sequências de comandos e agendamentos |
| | Piloto automático (`/piloto`) | A IA navega nos menus da TV por você |
| | Mensagens na tela (`/mensagens`) | Avisos e alertas por cima da imagem |
| | Visual da TV (`/visual`) | Tela inicial própria com tema e papel de parede |
| Sistema | Estatísticas (`/estatisticas`) | Tempo de uso, apps mais vistos e horários |
| | Relatório (`/relatorio`) | Compara com o período anterior, copia, exporta CSV e imprime |
| | Limite de uso (`/limite`) | Meta por dia, recado na tela e desligamento |
| | Diagnóstico (`/diagnostico`) | Testa cada trecho até a TV e diz o que fazer |
| | Acesso remoto (`/acesso-remoto`) | Controlar de fora de casa pela Vercel |
| | Sistema (`/sistema`) | Conexão, informações, console SSAP e registro |

Tudo também é alcançável pela busca **⌘K**.

---

## Site público

O endereço principal abre o site, e o painel fica em `/painel`. O site mora em `app/(site)`, as peças em `components/site` e os textos em `lib/site.ts`.
Rotas: `/`, `/recursos`, `/como-funciona`, `/piloto-automatico`, `/de-longe`, `/instalar`, `/perguntas` e `/privacidade`. Elas são liberadas sem PIN em `proxy.ts`; todo o resto continua fechado no acesso remoto.
No painel, "Voltar ao site" fica no pé da barra lateral e em Mais, no celular.

---

## Marca

<img src="public/brand/icone.svg" alt="Símbolo: sofá com o botão de tocar" width="72" align="left" />

O símbolo é um sofá visto de frente: o encosto traz o botão de tocar e o assento, a fresta da tela. É o lugar de onde se controla a TV. Limão `#C9F22C` sobre preto `#0A0A0A`, com azul `#3537EA` e rosa `#F531B3` no site. Letra Poppins no site e Geist no painel.

Arquivos em `public/brand/`: `icone.svg`, `simbolo-cor.svg`, `simbolo-preto.svg`, `simbolo-branco.svg`, `favicon.ico`, `apple-touch-icon.png`, `icone-192.png`, `icone-512.png` e `compartilhar.png`.
As duas ideias que não foram usadas estão em `docs/marca/`, com a folha de comparação.

<br clear="left"/>

---

## Acesso remoto

Site: **https://lg-tv-control.vercel.app** (projeto `lg-tv-control` na Vercel). Exige o código de acesso guardado em
`data/codigo-acesso-vercel.txt` neste computador.

```bash
npm run casa      # servidor local + ponte (túnel Cloudflare) juntos
npm run ponte     # só a ponte, com o servidor já rodando
```

```mermaid
flowchart LR
  U["Navegador fora de casa"] -->|login| V["Vercel<br/>proxy.ts, BRIDGE_MODE=remote"]
  V -->|lê o endereço cifrado| B[("Blob privado<br/>lg-tv-bridge")]
  P["scripts/ponte.mjs"] -->|grava a cada 5 min<br/>AES-256-GCM| B
  V -->|/api/* + x-bridge-secret| CF["Túnel rápido Cloudflare"]
  CF --> L["Servidor em casa :4747"]
  L -->|SSAP WebSocket :3000| TV["TV LG webOS"]
```

1. `scripts/ponte.mjs` abre um túnel rápido do Cloudflare para `localhost:4747` e grava o endereço, cifrado com
   `BRIDGE_SECRET` (AES-256-GCM), no Blob privado `lg-tv-bridge`. Renova a cada 5 minutos.
2. Na Vercel, `proxy.ts` exige o login, lê o endereço e repassa `/api/*` com o cabeçalho `x-bridge-secret`.
3. Em casa, `proxy.ts` recusa (401) qualquer pedido que chegue pelo túnel sem esse segredo.

| Onde | Variáveis |
|---|---|
| Vercel | `BRIDGE_MODE=remote`, `BRIDGE_SECRET`, `TV_PIN` (código de acesso), `BLOB_READ_WRITE_TOKEN` |
| Local (`.env.local`) | `BRIDGE_SECRET`, `BLOB_READ_WRITE_TOKEN`, `REMOTE_URL`, opcional `ANTHROPIC_API_KEY` e `TV_PIN` |

`vercel env pull` reescreve o `.env.local`: guarde o `BRIDGE_SECRET` antes. Deploy: `vercel deploy --prod` (o
`.vercelignore` impede que `data/` e `.env*` subam).

Pela internet, o estado atualiza a cada 2 s (o túnel não entrega SSE em tempo real), o upload vai até 4,5 MB e tudo
depende deste computador ligado com `npm run casa`.

---

## Recursos com IA

Os dois usam `claude-opus-5-5` com o fallback de recusa do servidor ativado e precisam de `ANTHROPIC_API_KEY` no
`.env.local`. Cada chamada é paga.

**O que está passando?** A TV não informa o título do filme. O botão manda o quadro atual para o Claude e mostra
título, ano, tipo e sinopse.

**Piloto automático.** Você escreve o objetivo ("mude o modo de imagem para Cinema") e o Claude navega nos menus com as
teclas do controle, uma tecla por passo, olhando a captura da tela a cada vez. Travas no servidor
(`lib/tv/autopilot.ts`):

- só teclas de navegação; números bloqueados, nunca digita senha;
- OK recusado se o item em foco falar em restaurar, redefinir, senha, segurança, atualização de software, concordar
  com tudo ou excluir conta, ou se a tela descrever uma confirmação de restaurar padrões;
- limite de passos e botão Parar.

---

## Ao vivo e Visual da TV

- **Ao vivo** espelha a tela a cerca de 1 quadro por segundo, sem som: a TV só permite tirar fotos da tela, cerca de
  1 s cada. Nesta TV funciona inclusive com a Netflix.
- **Visual da TV** é uma tela inicial própria (relógio, apps favoritos, entradas, automações, tema e papel de parede)
  que abre no navegador da TV e se navega com as setas e o OK. Configure e clique em **Abrir na TV**; dá para abrir
  sozinha quando a TV liga. O Home do controle volta para a tela da LG (trocar a tela da LG de verdade exigiria modo
  desenvolvedor ou root). A página fica em `/tv?k=<chave>` (chave em `data/tvhome.json`), escrita em ES5 para o
  navegador antigo do webOS 3.5.

---

## Como funciona por dentro

| Parte | Arquivo |
|---|---|
| Conexão SSAP persistente (WebSocket :3000), reconexão, heartbeat, assinaturas de volume, app e canal | `lib/tv/connection.ts` |
| Manifesto de pareamento (o bloco `signed` não pode mudar: a assinatura cobre ele) | `lib/tv/manifest.ts` |
| Botões, cursor e rolagem pelo socket de ponteiro | `lib/tv/connection.ts` (`button`, `move`, `click`, `scroll`) |
| Wake-on-LAN e descoberta SSDP | `lib/tv/wol.ts`, `lib/tv/discovery.ts` |
| Automações e agendamentos (conferidos a cada 20 s com o servidor rodando) | `lib/tv/automation.ts` |
| Biblioteca de mídia servida para a TV com suporte a Range | `lib/tv/media.ts`, `app/api/media/[id]` |
| Estado em tempo real (SSE, com troca automática para consulta a cada 2 s) | `app/api/tv/events`, `components/tv-provider.tsx` |
| Captura ao vivo e identificação pela IA | `lib/tv/live.ts`, `lib/tv/identify.ts` |
| Mapa de rotas (barra lateral, menu do celular e busca ⌘K) | `components/nav.ts` |
| Registro de uso para as estatísticas | `lib/tv/usage.ts` |
| Ponte com a Vercel | `lib/bridge.ts`, `lib/bridge-resolve.ts`, `proxy.ts`, `scripts/ponte.mjs` |

Dados locais em `data/` (fora do git): `config.json`, `macros.json`, `schedules.json`, `usage.json`, `tvhome.json`,
`media/` e `codigo-acesso-vercel.txt`.

---

## Privacidade aplicada na TV

Feito pelo controle em 22/11/2026, com captura de tela conferindo cada passo:

| O que | Onde | Antes | Agora |
|---|---|---|---|
| Rastreamento de anúncios | Geral → Publicidade → Limitar o Acompanhamento de Publicidade | desligado | **ligado** |
| Acordo de Informações sobre Visualização (LG + Alphonso, reconhece o que passa na tela, inclusive HDMI) | Geral → Sobre esta TV → Acordos de Usuário | aceito | **recusado** |
| Acordo de Publicidade com Base em Interesses | mesmo lugar | aceito | **recusado** |
| Recomendações Personalizadas | Geral → Sobre esta TV | ligado | desligado (a TV desativou sozinha) |

Mantidos: Termos de Uso (sem ele os apps da LG param), atualizações automáticas e DNS automático. Este firmware
brasileiro não tem "Live Plus" nem acordo de voz separados. Recusar os acordos reinicia a TV uma vez.
**Para desfazer:** marque de novo os acordos em Acordos de Usuário e desligue "Limitar o Acompanhamento de Publicidade".

---

## Limitações conhecidas

- Em outros modelos ou firmwares, a captura de conteúdo protegido (DRM, HDMI com HDCP) pode sair preta.
- "Apagar só a tela" depende do firmware; no webOS 3.5 pode não existir.
- O espelho fica em cerca de 1 quadro/s: a TV grava todas as capturas no mesmo arquivo, então capturas paralelas não aceleram.
- Ligar pela rede só funciona com "Ligar via Wi-Fi" ativo e a TV em espera (não com a tomada desligada).
- Agendamentos só disparam com o servidor rodando.

---

<div align="center">
<sub>Feito por <a href="https://estevamsouza.com.br">Estevam Souza</a> · <a href="https://github.com/estevam5s">@estevam5s</a></sub>
</div>

---

## Documentos legais, SEO e audiência

- Nove documentos em `/legal` (termos, privacidade, cookies, LGPD, licença, tratamento de dados, retenção, SLA e segurança da informação). Os textos ficam em `lib/legal.ts`, e os nomes do rodapé em `lib/legal-links.ts`. Descrevem só o que o sistema faz: mudou o sistema, mude o texto. Não passaram por advogado.
- Página 404 completa, `/sitemap.xml`, `/robots.txt`, endereço canônico, cartão de compartilhamento e ficha para buscadores. Tela nova do painel precisa entrar em `PAINEL`, no `proxy.ts`: endereço que não é do site nem do painel cai na 404.
- Audiência pelo medidor do portal (`https://sistemas.estevamsouza.com.br/m.js`), sem cookie e só nas páginas públicas.

## Licença

Software proprietário. Todos os direitos reservados. Uso restrito ao titular do repositório e a quem ele autorizar.
