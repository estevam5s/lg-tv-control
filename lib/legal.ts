/** Documentos legais Sala de Controle. Texto simples; [nome](endereço) vira link e `isto` vira código.
 *  Só descreve o que o sistema faz hoje: mudou o sistema, mude aqui. Revise com um advogado antes de vender o serviço. */
export type Secao = { h: string; p?: string[]; l?: string[] };
export type DocLegal = { slug: string; titulo: string; resumo: string; endereco?: string; secoes?: Secao[] };
export const LEGAL_DATA = "29 de dezembro de 2026";
export const LEGAL_ISO = "2026-12-25";
export const LEGAL: DocLegal[] = [
  {
    slug: "termos",
    titulo: "Termos de Uso",
    resumo: "O que você pode e não pode fazer, e o que esperar do sistema.",
    secoes: [
      {
        h: "1. O que é",
        p: [
          "A Sala de Controle é um painel para controlar uma TV LG com webOS pela rede de casa e, com o computador de casa ligado, também pela internet. O site é público; o painel abre só com o código de acesso.",
          "Projeto independente, sem ligação com a LG Electronics. LG e webOS são marcas dos seus donos."
        ]
      },
      {
        h: "2. Quem pode usar",
        p: [
          "O site é aberto. O painel serve para quem tem o código de acesso da casa.",
          "Quem tem acesso responde pela própria senha ou código e avisa se desconfiar de uso por outra pessoa."
        ]
      },
      {
        h: "3. O que não pode",
        p: [
          "Tentar entrar sem autorização, testar senhas, derrubar o serviço ou procurar falhas sem combinar antes. Se achou uma falha, avise pelo formulário de contato.",
          "Copiar telas, textos ou marca para se passar pelo sistema."
        ]
      },
      {
        h: "4. Limites",
        p: [
          "O sistema foi testado em uma TV só, a LG 43LJ551C-SB com webOS 3.5. Em outro modelo, alguma função pode não responder. Não use o piloto automático com tela que mostre dados bancários ou senhas.",
          "O sistema é oferecido como está. O responsável responde por danos causados por dolo ou culpa e nos casos em que a lei não permite afastar a responsabilidade, inclusive o Código de Defesa do Consumidor quando ele se aplicar."
        ]
      },
      {
        h: "5. Preço",
        p: [
          "Não há plano nem assinatura. A chave de IA, se você quiser usar o piloto automático, é paga por você à Anthropic."
        ]
      },
      {
        h: "6. Mudanças, lei e foro",
        p: [
          "Se estes termos mudarem, a data no topo da página muda junto.",
          "Vale a lei brasileira. O foro é o da comarca de Florianópolis, Santa Catarina, sem tirar do consumidor o direito de usar o foro da própria cidade."
        ]
      }
    ]
  },
  {
    slug: "privacidade",
    titulo: "Política de Privacidade",
    resumo: "Quais dados são tratados, para quê e com quem.",
    endereco: "/privacidade"
  },
  {
    slug: "cookies",
    titulo: "Política de Cookies",
    resumo: "O que fica guardado no seu navegador.",
    secoes: [
      {
        h: "1. Visitando o site",
        p: [
          "As páginas públicas não gravam cookie. Por isso não há aviso pedindo permissão.",
          "Se você mandar mensagem no chat, o navegador guarda o código da conversa, para você continuar de onde parou. Sem mensagem, nada é guardado pelo chat.",
          "Medição de audiência própria, sem cookie: página vista, cliques contados, tempo de tela, site de origem, tipo de aparelho e país, estado e cidade aproximados. O endereço IP é usado só na hora para achar a região e não é guardado; o código que evita contar a mesma pessoa duas vezes muda todo dia. O que você digita não é lido, e o sinal de privacidade do navegador (Global Privacy Control) desliga a medição."
        ]
      },
      {
        h: "2. No painel",
        l: [
          "`lgtv_session`: mantém o aparelho liberado no painel por 180 dias, depois do código de acesso."
        ],
        p: [
          "São cookies necessários: sem eles não dá para ficar conectado. Nenhum é de publicidade nem de outra empresa."
        ]
      },
      {
        h: "3. Preferências",
        p: [
          "O painel guarda no navegador preferências da tela, como a largura da barra lateral."
        ]
      },
      {
        h: "4. Como apagar",
        p: [
          "Limpe os dados do site nas configurações do navegador. Quem estiver conectado precisará entrar de novo."
        ]
      }
    ]
  },
  {
    slug: "lgpd",
    titulo: "LGPD: como cumprimos",
    resumo: "Como a Lei Geral de Proteção de Dados é seguida na prática.",
    secoes: [
      {
        h: "1. Papéis",
        p: [
          "O responsável pela Sala de Controle é Estevam Souza, desenvolvedor, pessoa física, no Brasil. Fale por aqui: [formulário de contato](https://www.estevamsouza.com.br/contact).",
          "Para o site, ele é o controlador. No computador de casa, quem instala controla os próprios dados."
        ]
      },
      {
        h: "2. Princípios na prática",
        l: [
          "Necessidade: os dados da TV ficam em casa, não no site.",
          "Transparência: estas páginas dizem o que é tratado e onde fica.",
          "Segurança: medidas descritas na [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Prevenção: a medição de audiência foi feita sem cookie e sem guardar IP."
        ]
      },
      {
        h: "3. Bases legais usadas",
        l: [
          "Legítimo interesse: segurança, auditoria e medição de audiência.",
          "Obrigação legal: guarda dos registros de acesso (Marco Civil da Internet).",
          "Execução do uso: manter conectado quem tem acesso."
        ]
      },
      {
        h: "4. Fornecedores que tratam dados",
        l: [
          "Vercel, Estados Unidos: hospedagem do site e registro técnico dos acessos.",
          "Cloudflare, Estados Unidos: túnel entre a internet e o computador de casa.",
          "Anthropic, Estados Unidos: recebe a foto da tela só quando você usa o piloto automático ou pede para identificar a imagem."
        ]
      },
      {
        h: "5. Encarregado e pedidos",
        p: [
          "Estevam Souza recebe os pedidos sobre dados pessoais pelo [formulário de contato](https://www.estevamsouza.com.br/contact). Diga qual sistema e qual pedido; não mande senha nem documento na primeira mensagem.",
          "A resposta sai em até 15 dias."
        ]
      },
      {
        h: "6. Incidente",
        p: [
          "Se um incidente puder causar risco ou dano relevante, a ANPD e as pessoas afetadas são avisadas em até 3 dias úteis, como pede a Resolução CD/ANPD nº 15/2024."
        ]
      }
    ]
  },
  {
    slug: "licenca",
    titulo: "Licença de Uso do Software",
    resumo: "O que a licença permite.",
    secoes: [
      {
        h: "1. De quem é",
        p: [
          "O código, a marca e as telas da Sala de Controle são de Estevam Souza, com todos os direitos reservados (Leis 9.609/1998 e 9.610/1998). O repositório é próprio e não tem licença de código aberto."
        ]
      },
      {
        h: "2. O que quem tem acesso pode fazer",
        p: [
          "Usar o sistema para a finalidade dele, enquanto o acesso estiver liberado. A licença é pessoal, sem exclusividade e não pode ser repassada."
        ]
      },
      {
        h: "3. O que não pode",
        p: [
          "Copiar, vender, alugar, publicar o código ou criar um produto derivado sem autorização por escrito. A engenharia reversa só é permitida nos casos previstos em lei."
        ]
      },
      {
        h: "4. Partes de terceiros",
        p: [
          "Bibliotecas de código aberto usadas no sistema continuam com as licenças delas.",
          "Projeto independente, sem ligação com a LG Electronics. LG e webOS são marcas dos seus donos."
        ]
      },
      {
        h: "5. Fim da licença",
        p: [
          "O acesso termina quando o responsável o retira ou quando estas regras são descumpridas."
        ]
      }
    ]
  },
  {
    slug: "dados",
    titulo: "Acordo de Tratamento de Dados",
    resumo: "Regras para quando o sistema tratar dados em nome de outra pessoa ou empresa.",
    secoes: [
      {
        h: "1. Quando vale",
        p: [
          "Hoje o sistema atende só a casa do responsável. Este acordo passa a valer se ele for operado para outra pessoa."
        ]
      },
      {
        h: "2. Papéis",
        p: [
          "O cliente é o controlador: decide quais dados entram e por quê. Estevam Souza é o operador: trata os dados só para prestar o serviço e seguindo as instruções do cliente (LGPD, art. 39)."
        ]
      },
      {
        h: "3. Obrigações do operador",
        l: [
          "Usar os dados só para a finalidade combinada.",
          "Manter sigilo e dar acesso só a quem precisa.",
          "Aplicar as medidas da [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Avisar o cliente em até 48 horas depois de confirmar um incidente com os dados dele.",
          "Ajudar o cliente a responder pedidos de titulares e da ANPD."
        ]
      },
      {
        h: "4. Suboperadores",
        l: [
          "Vercel, Estados Unidos: hospedagem do site e registro técnico dos acessos.",
          "Cloudflare, Estados Unidos: túnel entre a internet e o computador de casa.",
          "Anthropic, Estados Unidos: recebe a foto da tela só quando você usa o piloto automático ou pede para identificar a imagem."
        ],
        p: [
          "Um fornecedor novo é informado nesta página antes de começar a tratar dados do cliente."
        ]
      },
      {
        h: "5. Obrigações do cliente",
        p: [
          "Ter base legal para os dados, informar as pessoas e não enviar dado sensível que o serviço não peça."
        ]
      },
      {
        h: "6. Fim do serviço",
        p: [
          "Os dados do cliente são devolvidos ou apagados em até 30 dias, salvo o que a lei mandar guardar."
        ]
      }
    ]
  },
  {
    slug: "retencao",
    titulo: "Política de Retenção e Descarte de Dados",
    resumo: "Por quanto tempo cada dado fica e como é apagado.",
    secoes: [
      {
        h: "1. Prazos",
        l: [
          "Mensagens do chat: até serem apagadas pelo responsável ou a pedido.",
          "Sessão do painel: 180 dias no aparelho, ou até sair.",
          "Automações, pareamento e histórico: no computador de casa, até você apagar a pasta de dados.",
          "Foto enviada para a IA: usada naquele pedido; o sistema não guarda cópia na internet. Vale a política da Anthropic para o que ela recebe.",
          "Medição de audiência do site: 180 dias, apagada sozinha depois disso."
        ]
      },
      {
        h: "2. Como é apagado",
        p: [
          "Apagando a pasta de dados no computador de casa e saindo do painel nos aparelhos."
        ]
      },
      {
        h: "3. Quando não apagamos na hora",
        p: [
          "Quando a lei manda guardar (registros de acesso, por 6 meses) ou quando o dado é prova em uma disputa."
        ]
      },
      {
        h: "4. Como pedir",
        p: [
          "Pelo [formulário de contato](https://www.estevamsouza.com.br/contact), com resposta em até 15 dias."
        ]
      }
    ]
  },
  {
    slug: "sla",
    titulo: "Acordo de Nível de Serviço (SLA)",
    resumo: "O que esperar de disponibilidade e atendimento.",
    secoes: [
      {
        h: "1. O que este acordo cobre",
        p: [
          "O site da Sala de Controle. Como é gratuito, não existe porcentagem de disponibilidade prometida nem crédito por parada."
        ]
      },
      {
        h: "2. Objetivo",
        p: [
          "Manter no ar o dia todo e corrigir parada assim que ela for vista. É um objetivo, não uma garantia.",
          "O controle de longe depende do computador, da energia e da internet da casa. Com o computador desligado, o painel avisa e só o site continua no ar."
        ]
      },
      {
        h: "3. Atendimento",
        l: [
          "Falha de segurança ou suspeita de vazamento: tratada antes de tudo.",
          "Sistema fora do ar: correção no mesmo dia, sempre que possível.",
          "Defeito que não impede o uso e sugestão: sem prazo fixo."
        ],
        p: [
          "Canal: [formulário de contato](https://www.estevamsouza.com.br/contact)."
        ]
      },
      {
        h: "4. Manutenção",
        p: [
          "Uma atualização pode deixar o sistema fora do ar por alguns segundos, sem aviso."
        ]
      },
      {
        h: "5. Fora deste acordo",
        p: [
          "Internet de quem acessa e parada de fornecedores: Vercel, Cloudflare, Anthropic."
        ]
      },
      {
        h: "6. Prazos contratados",
        p: [
          "Quem precisar de prazo garantido precisa de um contrato próprio, por escrito."
        ]
      }
    ]
  },
  {
    slug: "seguranca-informacao",
    titulo: "Política de Segurança da Informação",
    resumo: "Como o sistema e os dados são protegidos.",
    secoes: [
      {
        h: "1. Objetivo",
        p: [
          "Proteger a confidencialidade, a integridade e a disponibilidade das informações, com medidas proporcionais ao risco de cada dado."
        ]
      },
      {
        h: "2. Medidas em vigor",
        l: [
          "Código de acesso obrigatório no painel da internet.",
          "O computador de casa recusa quem chega pelo túnel sem o segredo da ponte.",
          "O endereço da casa fica guardado cifrado, e a rede de casa não tem porta aberta no roteador.",
          "Conexão por HTTPS entre o navegador, o site e o túnel."
        ]
      },
      {
        h: "3. Acesso",
        p: [
          "Cada pessoa tem só o acesso de que precisa.",
          "Senhas e chaves não ficam no código nem no navegador."
        ]
      },
      {
        h: "4. Mudanças no sistema",
        p: [
          "O código fica em repositório com histórico. A versão anterior é mantida para voltar atrás se uma atualização falhar."
        ]
      },
      {
        h: "5. Incidentes",
        l: [
          "Conter: tirar o acesso e trocar as chaves afetadas.",
          "Investigar pelos registros disponíveis.",
          "Corrigir e registrar a causa.",
          "Avisar a ANPD e as pessoas afetadas quando houver risco ou dano relevante."
        ]
      },
      {
        h: "6. Achou uma falha?",
        p: [
          "Avise pelo [formulário de contato](https://www.estevamsouza.com.br/contact), sem publicar antes. Não acesse dados de outras pessoas nem derrube o serviço para provar."
        ]
      },
      {
        h: "7. Revisão",
        p: [
          "Esta política é revista uma vez por ano e depois de qualquer incidente relevante."
        ]
      }
    ]
  }
];
export const enderecoLegal = (d: DocLegal) => d.endereco ?? `/legal/${d.slug}`;
export const docLegal = (slug: string) => LEGAL.find((d) => d.slug === slug && d.secoes);
