# Fase 16 — grupos e mata-mata

## Regra de chaveamento

O sorteio oferece 1, 2 ou 4 grupos, somente quando cada grupo fica com pelo menos 3 times. Com 3 a 5 times, há um grupo e final direta; com 6 a 11, também pode haver dois grupos e semifinais cruzadas; com 12, quatro grupos e quartas de final. Assim avançam exatamente 2 por grupo, resultando em 2, 4 ou 8 classificados. Não há folgas, comparação de pontos entre grupos de tamanhos diferentes nem disputa de terceiro lugar. Em quatro grupos, as quartas são A1 × B2, C1 × D2, B1 × A2 e D1 × C2; o vencedor de cada par adjacente vai à semifinal. A posição do chaveamento é armazenada em `matches.round`, independente da ordem de exibição dos jogos.

O administrador vê as divisões disponíveis e quantos jogos cada time fará na fase de grupos. Uma divisão inválida, como 5 times em 2 grupos (um deles com apenas 2), é recusada com explicação. A classificação usa pontos e os desempates existentes **dentro** de cada grupo. O botão de gerar a próxima fase lista os jogos de grupo ainda abertos e só avança quando a fase anterior terminou.

## Sorteio e dados

O sorteio mantém a semente em `draws.seed`, grava `draws.group_count` e atribui `teams.group_name` com o mesmo gerador determinístico que distribui jogadores e goleiros. O grupo da partida fica em `matches.group_name`; `match_stage` ganhou `quartas`. A migration nova é `drizzle/0002_massive_liz_osborn.sql`, com snapshot e journal gerados pelo Drizzle. `pnpm exec drizzle-kit generate` informou “No schema changes, nothing to migrate” após a geração.

Os testes unitários reproduzem escalações **e grupos** a partir da mesma semente para todos os tamanhos de 3 a 12, inclusive com a ordem de entrada invertida. Cobrem grupos desiguais, tabelas separadas, final direta, cruzamento das semifinais, quartas e progressão após pênaltis. A artilharia e o goleiro seguem acumulados pelo torneio inteiro; pênaltis ficam fora das estatísticas. Gol contra e transação com lock do placar permaneceram no fluxo anterior.

## Verificação

- `pnpm build`: passou.
- `pnpm lint`: passou.
- `pnpm test`: 37/37 passaram, incluindo os 23 anteriores.
- Playwright com `E2E_NEON=1 pnpm test:e2e`: 7/7 passaram contra branch descartável. Um caso percorreu sorteio de 6 times em 2 grupos, tabela de 6 jogos, classificação conferida manualmente (6/3/0 pontos, saldos +3/0/−3 em cada grupo), semifinais cruzadas, pênaltis e final com campeão e vice. Os placares desse teste foram preparados no banco da branch de teste; sorteio, geração de fases e conferência das telas ocorreram pela interface.
- O caso de 12 times em 4 grupos verificou 4 cabeçalhos com 3 jogos cada e atalhos que levam diretamente ao grupo D. Com os 12 jogos de grupo ainda abertos, o administrador tentou gerar as quartas e recebeu a lista dos jogos pendentes; a consulta ao banco confirmou zero partidas decisivas. A captura pública mostra apenas os grupos e seus jogos, sem confrontos futuros inventados.
- Capturas de 390 px: [classificação](classificacao-390.png), [jogos com 2 grupos](jogos-390.png) e [jogos com 12 times em 4 grupos](jogos-12-times-390.png).
- A branch de teste foi destruída pelo runner. `neon branches list --project-id autumn-pond-21681417 --output json` mostrou apenas `production`.
- `npx @enmera/ai-design-check`: 0 erros, 10 avisos preexistentes em `globals.css`, `site-nav.tsx` e `ui.tsx`.

Na etapa de testes, a migration foi aplicada apenas nas branches descartáveis. A publicação e a aplicação em `production` são etapas posteriores a este relatório de implementação.

## `git status --short` antes do commit

```text
 M drizzle/meta/_journal.json
 M scripts/run-e2e.mjs
 M src/app/actions.ts
 M src/app/admin/jogos/[id]/page.tsx
 M src/app/admin/jogos/page.tsx
 M src/app/admin/sorteio/page.tsx
 M src/app/classificacao/data.ts
 M src/app/classificacao/page.tsx
 M src/app/globals.css
 M src/app/jogos/match-card.tsx
 M src/app/jogos/page.tsx
 M src/app/premiacao/page.tsx
 M src/db/schema.ts
 M src/lib/draw.ts
?? docs/fase16/
?? drizzle/0002_massive_liz_osborn.sql
?? drizzle/meta/0002_snapshot.json
?? e2e/groups.spec.ts
?? src/lib/groups.test.ts
?? src/lib/groups.ts
```
