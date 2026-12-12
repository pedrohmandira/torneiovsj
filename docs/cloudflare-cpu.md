# CPU no runtime local de Workers

Medição em 11/12/2026 com `wrangler dev` (OpenNext 1.20.20, Next.js 15.5.29, Wrangler 4.173.1), PostgreSQL 17 local e uma base com 20 jogadores, 9 partidas e 21 gols. A conexão local do Hyperdrive vai diretamente ao Postgres, sem o cache e o pool remoto. O Chrome DevTools Protocol `Profiler` do workerd amostrou CPU a cada 0,1 ms enquanto cada resposta era gerada. Os valores abaixo são **estimativas por amostragem** (`quantidade de amostras × 0,1 ms`), não a telemetria oficial de invocação da Cloudflare. Foram feitas duas séries de seis requisições sequenciais por rota, reiniciando o Worker entre elas. O primeiro acesso de cada série é mostrado separadamente; a faixa e mediana incluem as dez seguintes.

| Rota | Primeiros acessos | Dez acessos seguintes (faixa) | Mediana dos dez | Acima de 10 ms |
| --- | ---: | ---: | ---: | --- |
| `/` | 42,0 / 92,0 ms | 4,7–7,9 ms | 5,3 ms | 2/12, ambos primeiros |
| `/classificacao` | 13,1 / 10,0 ms | 5,0–9,2 ms | 6,1 ms | 1/12, primeiro |
| `/artilharia` | 8,2 / 8,1 ms | 5,7–14,8 ms | 9,3 ms | 4/12, após aquecimento |
| `/premiacao` | 13,7 / 10,2 ms | 5,4–15,4 ms | 7,7 ms | 6/12, inclusive após aquecimento |
| `/jogos` | 13,3 / 6,3 ms | 4,7–7,6 ms | 5,1 ms | 1/12, primeiro |
| `/admin/jogos/[id]` | 29,0 / 25,1 ms | 5,6–9,4 ms | 6,9 ms | 2/12, ambos primeiros |

Todos os acessos acima responderam HTTP 200. A rota administrativa foi medida com cookie assinado válido para uma partida existente. A segunda série incluiu uma redução de clientes Postgres criados por requisição nessa rota. O workerd local pode ter custo diferente da infraestrutura publicada, e a quantidade de dados do torneio ainda vai crescer. O plano gratuito **pode funcionar em uso leve, mas tem risco concreto de erro**: `/artilharia` e `/premiacao` cruzaram 10 ms mesmo após aquecimento; outras rotas cruzaram no primeiro acesso. O Worker tem alguma tolerância a estouros ocasionais, mas requisições consistentemente acima do limite podem terminar com erro 1102. É preciso medir a telemetria real após publicar para decidir se o plano pago é necessário.

Não foi colocado cache de página nem de consultas para placar, classificação e artilharia. As rotas são renderizadas dinamicamente, e o Hyperdrive de produção deve ser criado com `--caching-disabled`: suas consultas em cache não são invalidadas por escritas. A configuração `observability.enabled` em `wrangler.jsonc` permite observar `cpuTimeMs` e `exceededCpu` no painel da Cloudflare após a publicação. Só a execução publicada poderá confirmar o consumo real e o comportamento do pool remoto.

Fontes: [limite e tolerância de CPU](https://developers.cloudflare.com/workers/platform/limits/), [profiling local](https://developers.cloudflare.com/workers/observability/dev-tools/cpu-usage/), [cache de consultas Hyperdrive](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/).

## Neon São Paulo, PostgreSQL 18.7

Em 11/12/2026, medi novamente com `wrangler dev --local`, OpenNext e uma **branch descartável do Neon** clonada de `production`, com 20 jogadores, 4 times, 9 partidas encerradas e gols lançados pela interface. A binding local do Hyperdrive usou a URL pooled dessa branch. O script `scripts/profile-neon.mjs` executou duas séries independentes de 12 requisições por rota, reiniciando o Worker entre séries. O CDP `Profiler` amostrou CPU a cada 0,1 ms; o tempo total foi medido com `performance.now()` até consumir a resposta. Cada célula de faixa e mediana mostra série 1 / série 2, desconsiderando os dois primeiros acessos de cada série. CPU e espera de rede **não são a mesma medida**: a diferença entre tempo total e CPU inclui rede, banco, agendamento e outras esperas.

| Rota | Mediana CPU local PG17 anterior | CPU Neon primeiros acessos (série 1 / 2) | CPU Neon aquecida, faixa | CPU Neon aquecida, mediana | Tempo total Neon aquecido, mediana | CPU > 10 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `/` | 5,3 ms | 10,1 / 7,7 ms | 5,2–8,7 / 5,4–9,2 ms | 7,1 / 6,4 ms | 210 / 215 ms | 1/24 |
| `/classificacao` | 6,1 ms | 17,1 / 12,7 ms | 5,9–12,3 / 5,5–7,6 ms | 8,4 / 5,9 ms | 151 / 145 ms | 3/24 |
| `/artilharia` | 9,3 ms | 14,4 / 7,2 ms | 6,8–10,0 / 5,5–8,2 ms | 8,6 / 6,1 ms | 150 / 147 ms | 1/24 |
| `/premiacao` | 7,7 ms | 11,5 / 5,9 ms | 5,2–12,2 / 4,8–7,0 ms | 6,8 / 5,6 ms | 149 / 146 ms | 2/24 |
| `/jogos` | 5,1 ms | 8,8 / 7,2 ms | 5,7–8,8 / 5,1–7,5 ms | 6,8 / 5,7 ms | 219 / 214 ms | 0/24 |
| `/admin/jogos/[id]` | 6,9 ms | 30,7 / 27,0 ms | 8,7–27,3 / 5,7–21,2 ms | 9,4 / 7,1 ms | 232 / 220 ms | 8/24 |

Todas as respostas foram HTTP 200; a rota administrativa recebeu um cookie assinado válido. Antes da otimização abaixo, a mesma branch teve `/artilharia` com CPU aquecida de 5,8–8,8 ms e 5,5–14,7 ms, medianas de 6,5 e 7,0 ms; `/premiacao` teve 5,2–8,4 ms e 5,0–7,7 ms, medianas de 6,2 e 5,8 ms. O tempo total aquecido de `/artilharia` caiu de medianas 250/243 ms para 150/147 ms; `/premiacao`, de 238/245 ms para 149/146 ms. A CPU varia entre séries, então não atribuo sua variação exclusivamente à mudança.

`loadResults()` passou a reutilizar um único cliente Drizzle para a consulta do torneio e as demais consultas da página e a buscar somente as colunas usadas por classificação, artilharia e premiação. Não houve alteração de schema, regras de pontuação, cache ou resultados. O teste de simulação confrontou pontos, gols, artilharia, goleiros e premiação com cálculos independentes feitos a partir dos jogos lançados pela interface.

**Veredito: não há margem confiável para afirmar que o plano gratuito de 10 ms de CPU aguenta o sistema.** `/artilharia` passou de 10 ms em 1/24 requisições, `/premiacao` em 2/24, `/classificacao` em 3/24 e a página administrativa de jogo em 8/24, inclusive após aquecimento. As medianas ficaram abaixo de 10 ms, mas os estouros são reais na amostra local; o tamanho do torneio e a infraestrutura publicada podem alterar os números. Esta é uma medição do workerd local com rede até o Neon, sem o pool remoto do Hyperdrive. A telemetria `cpuTimeMs`/`exceededCpu` do Worker publicado permanece não verificada porque não houve deploy.

## Fase 10: páginas públicas em cache, invalidação por escrita

Medição local em 11/12/2026 com OpenNext 1.20.20, Next 15.5.29 e uma branch descartável do Neon com **20 jogadores, 9 partidas encerradas e 21 gols**, mesmo volume da medição anterior. `scripts/seed-profile.mjs` monta essa amostra e `scripts/profile-neon.mjs` usa CDP com intervalo de 0,1 ms. Foram 2 séries de 12 acessos por rota, reiniciando o workerd. O armazenamento R2 local persistiu entre séries, como persistiria entre reinícios do Worker; o primeiro acesso da primeira série é o primeiro após popular o cache. A mediana aquecida exclui os dois primeiros de cada série. Todos responderam HTTP 200. Os números são estimativas de amostragem local, não `cpuTimeMs` de produção.

| Rota | Antes: CPU aquecida mediana, séries 1/2 | Depois: CPU aquecida mediana, séries 1/2 | Depois: primeiro acesso, séries 1/2 | CPU > 10 ms antes → depois |
| --- | ---: | ---: | ---: | ---: |
| `/` | 7,1 / 6,4 ms | 0,7 / 0,6 ms | 2,8 / 1,4 ms | 1/24 → 0/24 |
| `/times` | não medida | 0,6 / 0,5 ms | 9,8 / 0,5 ms | — → 0/24 |
| `/classificacao` | 8,4 / 5,9 ms | 0,7 / 0,6 ms | 15,9 / 0,8 ms | 3/24 → 1/24 |
| `/artilharia` | 8,6 / 6,1 ms | 0,6 / 0,6 ms | 11,0 / 0,5 ms | 1/24 → 1/24 |
| `/premiacao` | 6,8 / 5,6 ms | 0,6 / 0,5 ms | 10,8 / 0,5 ms | 2/24 → 1/24 |
| `/jogos` | 6,8 / 5,7 ms | 0,6 / 0,7 ms | 10,4 / 0,9 ms | 0/24 → 1/24 |
| `/jogos/[id]` | não medida | 0,6 / 0,6 ms | 9,1 / 0,8 ms | — → 0/24 |
| `/admin/jogos/[id]` | 9,4 / 7,1 ms | 7,5 / 7,2 ms | 17,0 / 77,3 ms | 8/24 → 3/24 |

O maior valor aquecido da rota administrativa foi **9,6 ms**; nas públicas, **1,5 ms**. O pior valor da primeira requisição administrativa foi **77,3 ms**, excedendo o limite em **67,3 ms**. As leituras públicas após cache cabem com folga, mas uma invalidação reabre o custo da primeira renderização. **Veredito: ainda não cabe com segurança no limite gratuito de 10 ms por invocação**, sobretudo no primeiro acesso a `/admin/jogos/[id]` e na primeira renderização de `/classificacao`. A tolerância local a estouros ocasionais não garante o comportamento publicado. As Server Actions de escrita também não foram perfiladas; publicação e telemetria real continuam necessárias para uma decisão final.

O teste `E2E_NEON=1 E2E_WORKER_CACHE=1 pnpm test:e2e` executa uma build do Worker, abre o placar e a classificação para aquecer o cache, lança gol pela tela do admin, confirma **1×0 na visita pública seguinte**, encerra a partida e confirma **1 gol pró na classificação na visita seguinte**. A classificação só conta partidas encerradas, conforme a regra de negócio.

O cache incremental usa **R2 Standard**; o índice síncrono de invalidação usa **Durable Object SQLite**. Não há TTL nem cache regional, evitando uma janela de placar velho. KV foi descartado porque sua consistência eventual pode preservar valores velhos. O código prepara bindings, mas **não cria bucket, Durable Object ou qualquer recurso Cloudflare**. Antes de uma publicação futura, o bucket R2 `torneio-vsj-cache` precisará existir.

| Escrita | Páginas públicas invalidadas |
| --- | --- |
| Inscrição e adicionar/editar/remover jogador | `/` |
| Confirmar sorteio | `/`, `/times`, `/jogos`, `/jogos/[id]`, `/classificacao`, `/artilharia`, `/premiacao` |
| Editar nome/cor de time | `/times`, `/jogos`, `/jogos/[id]`, `/classificacao`, `/artilharia`, `/premiacao` |
| Gerar/adicionar/remover jogo | `/jogos`, `/jogos/[id]`, `/classificacao`, `/artilharia`, `/premiacao` |
| Reordenar ou iniciar jogo; lançar/desfazer/remover gol | `/jogos`, `/jogos/[id]` |
| Encerrar jogo | `/jogos`, `/jogos/[id]`, `/classificacao`, `/artilharia`, `/premiacao` |
| Corrigir pênaltis | `/jogos`, `/jogos/[id]`, `/premiacao` |
| Escolher goleiro | `/artilharia`, `/premiacao` |

As rotas `/admin` são dinâmicas. A tela `/admin/jogos/[id]` agora faz 5 consultas em vez de 6: busca apenas os dois times e seus elencos, junta os nomes dos artilheiros aos gols no SQL e seleciona apenas colunas usadas. O cálculo do placar passou a agregar gols no Postgres dentro da mesma transação com lock da partida.

Pelos [limites oficiais do Workers](https://developers.cloudflare.com/workers/platform/limits/), o plano Free oferece 100 mil requisições/dia e 10 ms de CPU por invocação. O [R2 Standard gratuito](https://developers.cloudflare.com/r2/pricing/) inclui 10 GB-mês, 1 milhão de operações classe A/mês e 10 milhões classe B/mês. O [Durable Objects SQLite gratuito](https://developers.cloudflare.com/durable-objects/platform/pricing/) inclui 100 mil requisições/dia, 5 milhões de linhas lidas/dia, 100 mil linhas escritas/dia e 5 GB de dados. Para um dia de 10 mil visitas públicas e 100 alterações, a ordem de grandeza é **10 mil leituras R2 e de índice, centenas de escritas e menos de alguns MB armazenados**, muito abaixo desses limites, embora cada navegação Next possa gerar mais de uma operação. [OpenNext recomenda R2 e desaconselha KV para invalidação](https://opennext.js.org/cloudflare/caching/).

Validação final: `pnpm build` passou; `pnpm build:worker` passou com a URL de uma branch Neon descartável injetada apenas no processo; `pnpm lint` passou; `pnpm test` passou (23/23); `E2E_NEON=1 pnpm test:e2e` passou (5/5); `E2E_NEON=1 E2E_WORKER_CACHE=1 pnpm test:e2e` passou (1/1). Nenhuma branch descartável foi mantida. `git diff --check` passou. Não houve deploy, recurso criado na Cloudflare ou commit.

Não verificado sem deploy real: `cpuTimeMs` e `exceededCpu` da Cloudflare, comportamento do R2/DO entre localidades, pool remoto do Hyperdrive, CPU das Server Actions e capacidade sob tráfego simultâneo. O adaptador oficial do tag cache retorna “não invalidado” se a leitura do Durable Object falhar; o teste prova frescor quando o índice está disponível, mas **não garante frescor durante uma falha desse índice**. Esse caso precisa de uma estratégia que falhe sem servir cache antigo antes de produção se o requisito de nunca mostrar placar velho inclui indisponibilidade parcial da Cloudflare.

`git status --short` ao entregar:

```text
 M docs/cloudflare-cpu.md
 M open-next.config.ts
 M playwright.config.ts
 M scripts/profile-neon.mjs
 M scripts/run-e2e.mjs
 M src/app/actions.ts
 M src/app/admin/jogos/[id]/page.tsx
 M src/app/artilharia/page.tsx
 M src/app/classificacao/page.tsx
 M src/app/jogos/[id]/page.tsx
 M src/app/jogos/match-card.tsx
 M src/app/jogos/page.tsx
 M src/app/page.tsx
 M src/app/premiacao/page.tsx
 M src/app/times/page.tsx
 M wrangler.jsonc
?? e2e/cache.spec.ts
?? scripts/seed-profile.mjs
```
