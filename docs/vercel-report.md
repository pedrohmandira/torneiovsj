# Fase 11 — Vercel como destino de deploy

Verificado em 11/12/2026, sem publicar ou criar projeto Vercel.

## Alterações

- `vercel.json` fixa as Functions em `gru1` (São Paulo), junto ao Neon existente. Next.js usa seu build e cache incremental nativos. `next.config.ts` não inicializa OpenNext no caminho padrão.
- `src/db/index.ts` usa `DATABASE_URL` na Vercel e reutiliza um cliente Postgres por instância, com `max: 2`, `idle_timeout: 10` e `prepare: false`. O caminho Hyperdrive permanece para Workers; `pnpm dev` ainda usa `DATABASE_URL` com `max: 5`.
- O mapa de `revalidatePath` por escrita em `docs/cloudflare-cpu.md` não mudou. O teste de cache agora pode rodar em `next build` + `next start` sem bindings Cloudflare.
- `README.md` traz o passo a passo de Vercel, incluindo migrations diretas na branch `production`, URL pooled para a aplicação e `ADMIN_PASSWORD` como variável Production.

## Verificação

| Comando | Saída essencial |
| --- | --- |
| `pnpm build` | exit 0; `Compiled successfully`; 12/12 páginas estáticas geradas; middleware e rotas admin na build |
| `pnpm lint` | exit 0; nenhum erro |
| `pnpm test` | 23 passed, 0 failed |
| `E2E_NEON=1 pnpm test:e2e` | 5 passed (14,8 s); branch descartável criada e excluída |
| `E2E_NEON=1 E2E_VERCEL_CACHE=1 pnpm test:e2e` | 1 passed (3,1 s); build de produção + `next start`; branch descartável criada e excluída |
| `pnpm build:worker` | exit 0; `OpenNext build complete` (alternativa Cloudflare ainda compila) |
| `git diff --check` | exit 0 |

O teste de cache aqueceu `/jogos/[id]` e `/classificacao`, lançou gol pela tela administrativa e confirmou **1×0 na próxima visita pública**. Depois encerrou a partida e confirmou **1 gol pró na classificação na próxima visita**. O teste usa a URL pooled de uma branch Neon temporária, `VERCEL=1` e cache incremental nativo do Next.js. O login de produção local foi exercitado por Chromium: acesso não autenticado a `/admin/jogos` redirecionou a `/admin/entrar`; depois do login, o cookie `vsj_admin` foi criado e aceito ao abrir `/admin/jogos`.

## Latência local contra o Neon São Paulo

Medição com `node scripts/profile-vercel.mjs <base-url>` após o teste de cache em `next start`, na branch Neon descartável com dois times, dois jogadores e uma partida recém-encerrada. Seis requisições sequenciais por rota, `performance.now()` até consumir o corpo. Mediana/faixa das cinco últimas. São tempos do computador local até servidor local e Neon remoto, **não** tempos da infraestrutura Vercel. Todas as respostas foram HTTP 200. As páginas públicas tinham cache aquecido após a build ou o teste.

| Rota | Primeiro acesso (ms) | Mediana aquecida (ms) | Faixa aquecida (ms) |
| --- | ---: | ---: | ---: |
| `/` | 21 | 2 | 1–3 |
| `/times` | 2 | 2 | 1–5 |
| `/classificacao` | 1 | 1 | 1–3 |
| `/artilharia` | 1 | 1 | 1–1 |
| `/premiacao` | 62 | 1 | 1–1 |
| `/jogos` | 1 | 1 | 1–1 |
| `/admin/entrar` | 5 | 4 | 3–5 |
| `/admin/jogadores` | 83 | 96 | 83–107 |
| `/admin/jogos` | 89 | 105 | 99–118 |
| `/jogos/[id]` | 143 | 4 | 1–6 |
| `/admin/jogos/[id]` | 124 | 137 | 131–146 |

As visitas públicas com cache aquecido não fazem consultas Postgres para renderizar o HTML. A rota administrativa `/admin/jogos/[id]` foi reduzida a **5 consultas** na fase 10 (registro em `docs/cloudflare-cpu.md`); a quantidade por rota nesta medição não foi instrumentada, portanto essa contagem é do código anterior e não uma nova medição. A primeira visita a `/jogos/[id]` gerou a página sob demanda; os acessos seguintes vieram do cache. O Neon pode suspender quando ocioso, e esta amostra pequena não representa carga concorrente.

## Decisões e limites

**Recomendo remover em uma etapa posterior** `open-next.config.ts`, `wrangler.jsonc`, `public/_headers` e os scripts `build:worker`/`preview`/`deploy`, além das dependências OpenNext/Wrangler. O plano gratuito Workers mostrou risco real de CPU em `/admin/jogos/[id]`, e manter dois caminhos de publicação aumenta a chance de usar o comando errado. Nenhum desses arquivos ou scripts foi removido agora; o dono decide. O README os identifica como alternativa histórica.

**Região:** `gru1` é São Paulo e consta na [lista oficial de regiões da Vercel](https://vercel.com/docs/regions). A [configuração oficial de Functions](https://vercel.com/docs/functions/configuring-functions/region) permite uma região no Hobby e `vercel.json` para fixá-la; o padrão, sem configuração, é `iad1` nos EUA. São Paulo minimiza a distância até o banco, sem necessidade de plano Pro para uma região. O Hobby tem cotas inclusas, não garantia de tráfego ilimitado: [uso de Functions](https://vercel.com/docs/functions/usage-and-pricing).

**Divergência documental:** a documentação atual do [Neon sobre PgBouncer](https://neon.com/docs/connect/connection-pooling) diz que prepared statements em nível de protocolo são suportados. A fase anterior tratava todos os prepared statements como incompatíveis com pooler. `postgres.js` usa esse tipo, mas mantive `prepare: false`, já validado pela suíte e compatível com o pooler, ao custo potencial de uma ida extra para descrever consultas. A [orientação atual do Neon para serverless](https://neon.com/docs/guides/serverless-connection-pooling) recomenda endpoint pooled, pool cliente de 1–2 conexões e timeout ocioso curto. A [documentação do Postgres.js](https://github.com/porsager/postgres#prepared-statements) confirma `prepare: false` e a opção `max`.

Sem deploy real, não foi verificado: build e limites reais do projeto Vercel Hobby, execução em `gru1`, comportamento do cache distribuído entre instâncias/regiões, latência real da Function, tempo de cold start, concorrência, cotas e custo. A validação local de `next start` não simula todos os detalhes da plataforma. `neon branches list --project-id autumn-pond-21681417` mostrou apenas `production` ao final. `.env.local` e `.neon` continuam ignorados pelo Git; não houve commit, deploy, migration em `production` ou recurso permanente criado.
