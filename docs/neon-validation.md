# Validação no Neon São Paulo — 11/12/2026

Projeto `autumn-pond-21681417`, branch `production`, PostgreSQL 18.7. As migrations `0000` e `0001` foram aplicadas pela conexão direta (`DATABASE_URL_UNPOOLED`). Consulta ao banco confirmou `citext`, as oito tabelas (`draws`, `goals`, `match_goalkeepers`, `matches`, `players`, `team_players`, `teams`, `tournaments`), o CHECK `matches_penalties_valid` e duas entradas em `drizzle.__drizzle_migrations`. `pnpm db:generate` informou “No schema changes, nothing to migrate”; `drizzle-kit check` passou. A branch `production` ficou sem inscrições de teste (`players = 0`). Nenhuma diferença de comportamento entre PostgreSQL 17 local e 18.7 Neon apareceu nos testes executados.

`pnpm build`, `pnpm build:worker`, `pnpm lint` e `pnpm test` passaram; os testes unitários foram 23/23. `E2E_NEON=1 pnpm test:e2e` passou 5/5 depois da otimização. O executor criou e removeu uma branch temporária a cada rodada, sem truncar `production`.

## Simulação pela interface

`E2E_NEON=1 E2E_SPEC=scripts/simulation.spec.ts pnpm test:e2e` passou em uma branch temporária removida ao final. O navegador cadastrou 20 participantes, dos quais quatro goleiros; sorteou quatro times de cinco, com um goleiro cada; gerou seis jogos; lançou gols, inclusive um contra e um com minuto, desfez um gol e lançou a correção; encerrou os seis jogos de grupos, duas semifinais e a final empatada em 1–1 com pênaltis de 4–3. Todos os nove jogos tiveram goleiros registrados para ambos os times.

| Etapa | Esperado a partir dos lançamentos | Obtido na tela |
| --- | --- | --- |
| Grupos, Azul | 6 pontos, 2 GP, 1 GC | 6, 2, 1 |
| Grupos, Vermelho | 0 pontos, 0 GP, 4 GC | 0, 0, 4 |
| Grupos, Amarelo | 6 pontos, 3 GP, 1 GC | 6, 3, 1 |
| Grupos, Branco | 6 pontos, 2 GP, 1 GC | 6, 2, 1 |
| Artilharia, Azul/Vermelho/Amarelo/Branco | 4/0/4/2 gols; gol contra fora da conta | 4/0/4/2 |
| Goleiros, Azul/Vermelho/Amarelo/Branco | 2/5, 5/4, 2/5, 2/4 gols sofridos por jogo; 3/0/3/2 jogos sem sofrer gol | 0,4 / 1,25 / 0,4 / 0,5; 3/0/3/2 |
| Final e premiação | Amarelo campeão nos pênaltis, Azul vice; artilheiros dos dois times com 4 gols | Confere |

A otimização em `src/app/classificacao/data.ts` usa um só cliente Drizzle por carregamento e seleciona somente as colunas consumidas pelas telas. Não adiciona cache nem altera schema ou regras. A simulação completa e os 5 Playwright passaram novamente após essa mudança.

## CPU e latência

As duas séries por rota de `wrangler dev` no runtime local de Workers, com a binding local do Hyperdrive conectada a outra branch de teste, estão tabuladas em [cloudflare-cpu.md](cloudflare-cpu.md). Medianas aquecidas de CPU, série 1 / série 2, em ms: `/` 7,1/6,4; `/classificacao` 8,4/5,9; `/artilharia` 8,6/6,1; `/premiacao` 6,8/5,6; `/jogos` 6,8/5,7; `/admin/jogos/[id]` 9,4/7,1. Medianas de tempo total, na mesma ordem: 210/215, 151/145, 150/147, 149/146, 219/214, 232/220 ms. Houve 1, 3, 1, 2, 0 e 8 requisições acima de 10 ms de CPU, respectivamente, em 24 amostras por rota.

**Veredito:** o plano gratuito de 10 ms de CPU não tem margem confiável para este sistema; houve estouros inclusive após aquecimento. O teste local não verifica o `cpuTimeMs` ou `exceededCpu` de um Worker publicado nem o pool remoto real do Hyperdrive. Não houve deploy na Cloudflare.

No fim, `git status --short` mostrou `.gitignore`, `README.md`, `docs/cloudflare-cpu.md`, `package.json`, `playwright.config.ts`, `pnpm-lock.yaml`, `scripts/run-e2e.mjs`, `src/app/classificacao/data.ts` modificados e `scripts/profile-neon.mjs`, `scripts/simulation.spec.ts`, este relatório novos. `.gitignore` já estava modificado antes desta tarefa; sua regra para `.neon` foi preservada. `git check-ignore` confirmou `.env.local` e `.neon` ignorados, e `git ls-files` não listou nenhum deles. Nenhuma branch de teste permaneceu no Neon; a lista final mostrou somente `production`.
