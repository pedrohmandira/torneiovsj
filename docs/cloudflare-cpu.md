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
