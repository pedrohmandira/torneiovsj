# Fase 18 — feedback dos formulários administrativos

O `Button` compartilhado agora lê `useFormStatus` dentro de cada formulário, desabilita o envio enquanto a Server Action está pendente e anuncia a ação por `aria-live`, `aria-busy` e nome acessível. O conteúdo original continua ocupando o espaço do botão, mesmo invisível durante o envio, para preservar largura e altura. Uma trava síncrona por formulário impede dois cliques antes de React atualizar `pending`; ela é liberada quando a ação termina. O formulário de gol usa “Lançando gol…”; os outros botões usam verbos simples conforme a ação.

Escolha baseada na [documentação do React 19 para `useFormStatus`](https://react.dev/reference/react-dom/hooks/useFormStatus) e na [documentação de formulários do Next 15](https://nextjs.org/docs/15/app/guides/forms): o hook lê o estado da ação do formulário pai, então o controle fica no componente filho compartilhado. `useActionState` exigiria alterar cada formulário e sua assinatura de ação.

## Evidência

- `pnpm build`: passou.
- `pnpm lint`: passou.
- `pnpm test`: 37/37.
- `E2E_NEON=1 pnpm test:e2e`: 11/11, incluindo os 8 testes anteriores, em branch descartável removida ao final.
- O novo teste de toque duplo em `e2e/tournament.spec.ts` dispara dois `click()` no mesmo ciclo JavaScript, segura a resposta do POST, verifica botão desabilitado e anunciado, mede largura e altura, e depois confirma **um POST, um registro em `goals` e placar de um gol**.
- O teste de dois admins enviando gols de jogadores diferentes em paralelo confirmou **dois registros** e placar **1 a 1**.
- O teste de dois envios independentes com os mesmos dados de gol confirmou **dois registros**. `addGoal` em `src/app/actions.ts` insere um novo `goals` a cada chamada válida dentro da transação com lock; o lock serializa o placar, mas não deduplica a operação. A proteção completa exige uma chave de idempotência criada por tentativa de lançamento, enviada no formulário e registrada com unicidade na mesma transação, de modo que repetir a mesma chave retorne o primeiro resultado enquanto chaves diferentes de admins diferentes continuem válidas. **Isso foi apenas proposto; a transação e o schema não foram alterados.**
- [Captura do botão “Lançando gol…” em 390 px](pending-goal-390.png).

Nenhuma migration foi aplicada em `production`.
