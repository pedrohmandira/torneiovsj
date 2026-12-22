# Sorteio ao vivo — Torneio Vila São João

O formulário administrativo escolhe a quantidade de times e a divisão de grupos sem mostrar nomes. Ao confirmar, o servidor cria a seed com `randomUUID`, valida o elenco e o estado do torneio, grava os times e o registro em `draws` na mesma transação e abre `/sorteio`. Outro sorteio exige marcar a substituição. A edição posterior de nome e cor continua disponível.

`drawTeamsWithTrace` usa as mesmas chamadas aleatórias de `drawTeams` e registra, durante a execução, cada atribuição de jogador e a ordem sorteada dos grupos. A página pública recalcula a sequência com a seed e o elenco atual e a confere contra os membros e grupos gravados. Quando o elenco mudou, mostra os times gravados na ordem estável de nome e ID e sinaliza que a sequência original não está mais disponível. Como a tabela `draws` não armazena um snapshot do elenco, jogadores removidos depois do sorteio não podem ser recuperados; a reprodução permanece consistente com `/times`. Não houve migration.

A página informa número sequencial, horário em São Paulo e seed; oferece reprodução, pausa, velocidade, pulo para o resultado, tela cheia e som opcional desligado por padrão. A animação respeita movimento reduzido.

Capturas Playwright: `meio-1920x1080.png`, `meio-390x844.png`, `final-1920x1080.png` e `final-390x844.png` nesta pasta.

Verificação local: `pnpm lint` sem avisos; `pnpm test` com 39 testes aprovados; `pnpm build` aprovado; `pnpm test:e2e` com 11 testes aprovados em banco PostgreSQL local descartável; repetição específica de `groups.spec.ts` com 2 testes aprovados após o ajuste visual. As quatro imagens têm exatamente os tamanhos indicados no nome.

## Revisão da animação

O chip voador é removido imediatamente ao pausar, pular ou recomeçar, e também na limpeza de cada etapa; a conclusão natural não deixa elementos sobre os cards. O voo começa após a aparição do nome, na borda inferior do painel, sem cobrir o destaque. O rótulo público agora é “Código do sorteio (semente)” em `/sorteio` e `/times`. As quatro capturas foram regeneradas; o E2E do sorteio conferiu o trajeto e a ausência de chips após pausa, pulo e término natural (2 testes aprovados). `pnpm lint`, `pnpm test` (39 testes) e `pnpm build` passaram.
