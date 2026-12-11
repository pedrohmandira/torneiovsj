# Fase 7 — Workers e Hyperdrive

## Alterações

- `@opennextjs/cloudflare` 1.20.20 e Wrangler 4.173.1, `open-next.config.ts`, `wrangler.jsonc`, scripts `build:worker`, `preview` e `deploy`.
- `src/db/index.ts`: binding `HYPERDRIVE` no Worker, `DATABASE_URL` no `pnpm dev`; prepared statements ativos e `fetch_types: false` no Hyperdrive. As páginas de partidas agora reutilizam o mesmo cliente Drizzle dentro de cada requisição.
- Middleware de admin permaneceu com Web Crypto HMAC e cookie. Acesso sem cookie redirecionou (307); cookie válido permitiu acesso (200).
- README atualizado com Neon, Hyperdrive sem cache, migrations, secret e publicação. `docs/cloudflare-cpu.md` contém os detalhes da medição.

## Verificação local

- `pnpm build`: passou; as páginas de dados aparecem como dinâmicas (`ƒ`).
- `pnpm lint`: passou.
- `pnpm test`: 23/23 passaram.
- `pnpm build:worker`: OpenNext concluiu e criou `.open-next/worker.js`.
- `pnpm exec wrangler deploy --dry-run --outdir /tmp/vsj-worker-dryrun`: passou; bundle gzip 1154,09 KiB, sem publicar.
- `pnpm dev --port 3002` com Postgres 17 local e `.env.local`: `/` e `/jogos` deram 200; admin sem cookie deu 307. A porta 3000 já estava ocupada por outro processo.
- `wrangler dev` com binding local para Postgres: `/`, `/classificacao`, `/artilharia`, `/premiacao`, `/jogos`, `/jogos/58d98167-8927-403f-bf40-32cf86480e52`, `/times`, `/inscricao`, `/admin/entrar`: 200; `/admin/jogos` e `/admin/jogos/58d98167-8927-403f-bf40-32cf86480e52` sem cookie: 307; `/admin/jogos/58d98167-8927-403f-bf40-32cf86480e52` com cookie válido: 200.

## CPU e veredito

Medição com profiler do workerd local, intervalo de amostragem 0,1 ms, duas séries de seis acessos por rota. São estimativas, não a telemetria da conta Cloudflare. Base local: 20 jogadores, 9 partidas, 21 gols.

| Rota | Primeiros acessos | Faixa dos dez seguintes | Mediana dos dez | Acima de 10 ms |
| --- | ---: | ---: | ---: | ---: |
| `/` | 42,0 / 92,0 ms | 4,7–7,9 ms | 5,3 ms | 2/12 |
| `/classificacao` | 13,1 / 10,0 ms | 5,0–9,2 ms | 6,1 ms | 1/12 |
| `/artilharia` | 8,2 / 8,1 ms | 5,7–14,8 ms | 9,3 ms | 4/12 |
| `/premiacao` | 13,7 / 10,2 ms | 5,4–15,4 ms | 7,7 ms | 6/12 |
| `/jogos` | 13,3 / 6,3 ms | 4,7–7,6 ms | 5,1 ms | 1/12 |
| `/admin/jogos/[id]` | 29,0 / 25,1 ms | 5,6–9,4 ms | 6,9 ms | 2/12 |

O plano gratuito tem risco concreto, principalmente em `/artilharia` e `/premiacao`, que excederam 10 ms após aquecimento. O limite é por invocação e a Cloudflare tolera alguns estouros isolados, mas pode encerrar invocações que ultrapassem o limite com frequência. Não foi usado cache de leituras mutáveis; o Hyperdrive precisa ser criado com `--caching-disabled` para evitar placares obsoletos.

## Documentação e diferenças da especificação

- A [documentação atual de Workers](https://developers.cloudflare.com/workers/platform/limits/) confirma 10 ms de CPU no gratuito, mas mostra tamanho máximo de Worker de **64 MiB**, diferente de guias antigos do OpenNext que falam em 3 MiB. O dry run gerou 1,15 MiB gzip.
- A [documentação atual de Postgres.js com Hyperdrive](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-drivers-and-libraries/postgres-js/) orienta **não usar `prepare: false`** com Hyperdrive; o código local antigo usava essa opção. Ela foi preservada apenas para o Postgres local tradicional.
- A [documentação do cache Hyperdrive](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/) diz que SELECTs armazenados não são invalidados por escritas. Por isso o guia de deploy desliga o cache.
- A [documentação atual do OpenNext](https://opennext.js.org/cloudflare/get-started) usa `global_fetch_strictly_public` e `WORKER_SELF_REFERENCE` na configuração, além de `nodejs_compat`.
- A [documentação atual de desenvolvimento local](https://developers.cloudflare.com/hyperdrive/configuration/local-development/) diz que a binding local conecta diretamente ao Postgres; pool e cache reais exigem binding remota ou publicação.

## Pendente por falta de conta

Não foram criados recursos no Neon ou Cloudflare e não houve deploy. A conexão TLS com Neon, o pool real do Hyperdrive, o secret remoto, o consumo real de CPU e os limites de consultas do plano gratuito precisam ser verificados pelo dono depois de seguir o README.

## Estado do Git

`git status --short` ao terminar (sem commit):

```text
 M .gitignore
 M README.md
 M eslint.config.mjs
 M next.config.ts
 M package.json
 M pnpm-lock.yaml
 M pnpm-workspace.yaml
 M src/app/admin/jogos/[id]/page.tsx
 M src/app/jogos/[id]/page.tsx
 M src/db/index.ts
?? docs/
?? e2e/
?? open-next.config.ts
?? playwright.config.ts
?? public/_headers
?? scripts/
?? wrangler.jsonc
```

Arquivos desta tarefa: `.gitignore`, `README.md`, `next.config.ts`, `package.json`, `pnpm-lock.yaml`, `src/db/index.ts`, `src/app/admin/jogos/[id]/page.tsx`, `src/app/jogos/[id]/page.tsx`, `wrangler.jsonc`, `open-next.config.ts`, `public/_headers`, `docs/cloudflare-cpu.md` e este relatório. `eslint.config.mjs`, `pnpm-workspace.yaml`, `e2e/`, `playwright.config.ts`, `scripts/` e outras linhas dos arquivos compartilhados foram alterados pelo worker paralelo de testes de navegador.
