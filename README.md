# Sala de Controle · TV LG

Painel em Next.js para controlar uma TV LG webOS pela rede de casa: controle remoto, touchpad, teclado,
apps, entradas, canais, transmissão de arquivos, automações agendadas, avisos na tela e console SSAP.

Testado na LG 43LJ551C-SB (webOS 3.5).

## Rodar

```bash
npm install
npm run build
npm start          # http://localhost:4747 e http://<ip-deste-mac>:4747 no celular
```

Para desenvolvimento: `npm run dev` (mesma porta).

O servidor precisa ficar **na mesma rede da TV**. Para usar de fora de casa existe o site na Vercel,
que conversa com este computador por uma ponte (veja "Acesso remoto").

## Acesso remoto (Vercel)

Site: **https://lg-tv-control.vercel.app** (projeto `lg-tv-control`, time ACME). Exige código de acesso,
guardado em `data/codigo-acesso-vercel.txt` neste computador.

```bash
npm run casa      # servidor local + ponte (túnel Cloudflare) juntos
npm run ponte     # só a ponte, se o servidor já estiver rodando
```

Como funciona:
1. `scripts/ponte.mjs` abre um túnel rápido do Cloudflare para `localhost:4747` e grava o endereço,
   criptografado com `BRIDGE_SECRET` (AES-256-GCM), no Blob **privado** `lg-tv-bridge` da Vercel. Renova a cada 5 min.
2. Na Vercel (`BRIDGE_MODE=remote`), `proxy.ts` exige o login, lê o endereço e repassa `/api/*` com `x-bridge-secret`.
3. Em casa, `proxy.ts` recusa (401) qualquer pedido que chegue pelo túnel sem esse segredo.

Variáveis na Vercel: `BRIDGE_MODE=remote`, `BRIDGE_SECRET`, `TV_PIN` (código de acesso), `BLOB_READ_WRITE_TOKEN`.
Locais (`.env.local`): `BRIDGE_SECRET`, `BLOB_READ_WRITE_TOKEN`, `REMOTE_URL`.
Atenção: `vercel env pull` reescreve o `.env.local`; guarde o `BRIDGE_SECRET` antes.

Limites pela internet: o estado atualiza a cada 2 s (o túnel não entrega SSE em tempo real), uploads até 4,5 MB,
e tudo depende de este computador estar ligado com `npm run casa`.

Deploy: `vercel deploy --prod` (o `.vercelignore` impede que `data/` e `.env*` subam).

### No celular

`localhost` no celular aponta para o próprio celular. Use o IP do Mac na mesma rede Wi-Fi:
`http://<ip-do-mac>:4747/controle` (o painel mostra o endereço e um QR code em **Usar no celular**,
no rodapé do menu). No celular o `/controle` vira um app de tela cheia com abas: Controle (gestos ou
direcional), Touchpad, Teclado, Tela (espelho ao vivo) e Apps. "Adicionar à tela de início" instala como app.

## Primeira conexão

Na primeira vez a TV mostra um pedido de conexão; aceite com o controle. A chave de pareamento fica
em `data/config.json` (fora do git). Para trocar de TV ou parear de novo: **Sistema › Conexão**.

Para ligar a TV pela rede (Wake-on-LAN), ative na TV: Configurações › Geral › **Ligar via Wi-Fi**
(ou "Mobile TV On"). Reserve o IP da TV no roteador para ele não mudar.

## Ao vivo e "o que está passando"

- **Ao vivo** espelha a tela da TV a cerca de 1 quadro por segundo, sem som (a TV só permite tirar
  fotos da tela, ~1 s cada). Funciona inclusive com a Netflix nesta TV.
- A TV não informa o título do filme. Para identificar pela imagem, crie `.env.local` com
  `ANTHROPIC_API_KEY=...` e reinicie: o botão "O que está passando?" manda o quadro atual para o
  Claude (`claude-opus-5-5`, com fallback de recusa do servidor ativado) e mostra título, ano, tipo e sinopse.
  Cada identificação é uma chamada paga da API.

## Visual da TV

Tela inicial própria (relógio, apps favoritos, entradas, automações, tema e papel de parede) que abre
no navegador da TV e se navega com as setas e o OK. Configure em **Visual da TV** e clique em
**Abrir na TV**; opcionalmente ela abre sozinha quando a TV liga. O botão Home do controle volta para
a tela da LG. Substituir a tela inicial da LG de verdade exigiria modo desenvolvedor ou root.
A página da TV fica em `/tv?k=<chave>` (chave em `data/tvhome.json`), escrita em ES5 para o navegador antigo do webOS 3.5.

## PIN (opcional)

Qualquer pessoa na sua rede consegue abrir o painel. Para exigir senha, crie `.env.local`:

```
TV_PIN=1234
```

## Como funciona

| Parte | Arquivo |
|---|---|
| Conexão SSAP persistente com a TV (WebSocket :3000), reconexão, heartbeat, assinaturas de volume/app/canal | `lib/tv/connection.ts` |
| Manifesto de pareamento (o bloco `signed` não pode ser alterado: a assinatura cobre ele) | `lib/tv/manifest.ts` |
| Botões, cursor e rolagem via socket de ponteiro | `lib/tv/connection.ts` (`button`, `move`, `click`, `scroll`) |
| Wake-on-LAN e descoberta SSDP | `lib/tv/wol.ts`, `lib/tv/discovery.ts` |
| Automações e agendamentos (verificados a cada 20 s enquanto o servidor roda) | `lib/tv/automation.ts` |
| Biblioteca de mídia servida para a TV com suporte a Range | `lib/tv/media.ts`, `app/api/media/[id]` |
| Estado em tempo real para o navegador (Server-Sent Events, com troca automática para consulta a cada 2 s) | `app/api/tv/events`, `components/tv-provider.tsx` |
| Mapa de rotas (barra lateral, menu do celular e busca ⌘K) | `components/nav.ts` |
| Registro de uso para as estatísticas | `lib/tv/usage.ts` |
| Ponte com a Vercel | `lib/bridge.ts`, `proxy.ts`, `scripts/ponte.mjs` |

Dados locais em `data/` (gitignored): `config.json`, `macros.json`, `schedules.json`, `usage.json`, `tvhome.json`,
`media/`, `codigo-acesso-vercel.txt`.

## Limitações conhecidas

- Em outros modelos/firmwares a captura de conteúdo protegido (DRM, HDMI com HDCP) pode sair preta; nesta TV a Netflix aparece normalmente.
- "Apagar só a tela" depende do firmware; no webOS 3.5 pode não existir.
- O espelho ao vivo fica em ~1 quadro/s: a TV grava todas as capturas no mesmo arquivo, então capturas paralelas não aceleram.
- Ligar pela rede só funciona com "Ligar via Wi-Fi" ativo e a TV em espera (não na tomada desligada).
- Agendamentos só disparam com o servidor rodando.
