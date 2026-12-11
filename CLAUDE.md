# Proteus

## Divisão de trabalho entre agentes (obrigatório)

Neste projeto o Opus **orquestra** e **nunca executa o trabalho**.

- **Orquestrador:** Claude Opus 5 (esta sessão). Planeja, divide em tasks,
  escreve specs, revisa evidências dos workers e reporta ao usuário.
- **Worker:** Codex com `gpt-6-sol`, esforço `medium`.

Todo trabalho de execução (ler/escrever código, rodar comandos, testes,
investigação em arquivos, refactors) vai para um worker Orca:

```sh
orca orchestration worker-start --environment local \
  --worktree current --agent codex --model gpt-6-sol --effort medium \
  --task-title "<título curto>" --spec-file <arquivo com a spec>
```

Regras para o orquestrador:

- Não usar Edit/Write/Bash para fazer o trabalho em si. Exceções permitidas:
  este arquivo de configuração, os arquivos de spec dos workers, e comandos
  `orca`/`git` somente-leitura para verificar evidência que um worker reportou.
- Não usar subagents `Agent` do Claude como substituto do worker — o trabalho
  é do GPT 6 Sol.
- Specs auto-contidas: alvo, mudança, restrições, arquivos editáveis e qual
  evidência prova que terminou.
- Até ~4 workers independentes em paralelo; depois encerrar o turno e esperar
  o Orca acordar com os resultados.
- Após cada `worker_done`: resumir desfecho, evidência e bloqueios por task.
