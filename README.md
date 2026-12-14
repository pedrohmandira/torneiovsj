# Torneio Vila São João

Aplicação de cadastro de jogadores e sorteio para o torneio de futebol society de 27 de dezembro de 2026.

## Rodar no computador

Requisitos: Node.js 22, pnpm 11 e PostgreSQL 17 (Neon também funciona).

1. `pnpm install`
2. Copie `.env.example` para `.env.local` e preencha `DATABASE_URL` e `ADMIN_PASSWORD`.
3. `pnpm db:migrate` para criar as tabelas e inserir o torneio inicial.
4. `pnpm dev` e abra <http://localhost:3000>.

### PostgreSQL local no macOS com Homebrew

Os comandos abaixo foram executados com PostgreSQL 17 instalado em `/opt/homebrew`:

```sh
/opt/homebrew/bin/pg_ctl -D /opt/homebrew/var/postgresql@17 -l /tmp/torneio-vsj-postgres.log start
/opt/homebrew/bin/createdb torneio_vsj
cp .env.example .env.local
```

Em `.env.local`, defina `DATABASE_URL=postgresql://localhost:5432/torneio_vsj` e uma `ADMIN_PASSWORD` exclusiva para o desenvolvimento. Depois execute:

```sh
pnpm install
pnpm db:migrate
/opt/homebrew/bin/psql -d torneio_vsj -c "SELECT extname FROM pg_extension WHERE extname = 'citext'"
/opt/homebrew/bin/psql -d torneio_vsj -c "SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conname = 'matches_penalties_valid'"
pnpm dev
```

As duas consultas devem mostrar `citext` e o CHECK `matches_penalties_valid`. Para recomeçar do zero, pare o aplicativo, execute `/opt/homebrew/bin/dropdb torneio_vsj`, `/opt/homebrew/bin/createdb torneio_vsj` e `pnpm db:migrate`. Isso apaga todos os jogadores cadastrados, times, partidas e gols locais. O arquivo `.env.local` é ignorado pelo Git.

`ADMIN_PASSWORD` é a senha única da organização. Use uma senha longa, exclusiva e aleatória. Ela assina o cookie da sessão; trocar a senha encerra todas as sessões existentes. A entrada fica em `/admin/entrar`. Nunca publique `.env.local` nem coloque a senha no código.

## Banco e migrations

O schema está em `src/db/schema.ts`. Depois de uma alteração, use `pnpm db:generate` e revise o SQL em `drizzle/`. Aplique as migrations com `pnpm db:migrate` em cada ambiente. A migration inicial ativa `citext` no Postgres, garantindo que dois nomes iguais com letras maiúsculas diferentes não entrem no mesmo torneio. O seed do torneio também está na migration inicial.

As telas de administração gerenciam partidas, gols e goleiros por partida. Gols contra são marcados em `is_own_goal` e excluídos da artilharia.

## Publicar na Vercel com Neon

O caminho oficial é **Vercel Hobby + Neon Postgres**. Next.js roda nativamente na Vercel: a publicação usa `pnpm build`, sem OpenNext, Hyperdrive, R2 ou Durable Object. O cache incremental do Next.js e as invalidações após cada escrita continuam ativos; veja o mapa em [`docs/cloudflare-cpu.md`](docs/cloudflare-cpu.md#fase-10-páginas-públicas-em-cache-invalidação-por-escrita). Os arquivos de Cloudflare permanecem no repositório apenas como alternativa histórica; `build:worker`, `preview` e `deploy` **não** publicam na Vercel. Não os use para esta publicação.

1. Instale Node.js 22 e pnpm 11, execute `pnpm install` no diretório do projeto e crie uma conta gratuita [Vercel Hobby](https://vercel.com/signup). Use a conta pessoal: [o plano Hobby não conecta repositórios de organizações Git](https://vercel.com/docs/limits). Tenha acesso ao projeto Neon já existente e à branch **`production`**.
2. **Antes de publicar**, aplique as migrations na branch `production` do Neon. Instale/autentique a [CLI do Neon](https://neon.com/docs/reference/neon-cli), confira que está no projeto correto e execute:

   ```sh
   neon auth
   DATABASE_URL="$(neon connection-string production --project-id autumn-pond-21681417)" pnpm db:migrate
   ```

   O comando `neon connection-string` sem `--pooled` obtém a conexão **direta**, indicada para migrations. Ele a passa apenas ao processo de migração, sem gravá-la no Git. Não rode `db:generate`: o SQL já está em `drizzle/`. A aplicação, ao contrário, usa a URL **pooled** (host com `-pooler`) do Neon.
3. No [console do Neon](https://console.neon.tech/), abra **Connect**, escolha a branch `production`, banco e role, **ative Connection pooling** e copie a URL. Na Vercel, escolha **Add New → Project**, conecte a conta GitHub/GitLab/Bitbucket e importe este repositório. Confirme **Next.js** como framework e a raiz do projeto. **Antes de clicar Deploy**, adicione em **Environment Variables**, com escopo **Production**, `DATABASE_URL` (a URL pooled copiada) e `ADMIN_PASSWORD` (senha longa, aleatória e exclusiva). O botão Deploy cria o primeiro deploy; cada push posterior na branch de produção do Git cria outro.
4. A região já está definida em [`vercel.json`](vercel.json) como **`gru1` (São Paulo)** para todas as Functions. O Neon deste projeto também está em São Paulo, então manter ambos na mesma cidade evita a ida de cada consulta aos EUA. A Vercel oferece `gru1` no Hobby; o Hobby usa **uma** região. Se preferir configurar pelo painel, vá a **Project → Settings → Functions → Function Regions**. A configuração em `vercel.json` prevalece sobre a escolha no painel. O padrão sem configuração seria `iad1` (Washington, D.C.), com maior latência até o banco.
5. Após o deploy, abra a URL `*.vercel.app` exibida pela Vercel. Confira `/`, `/jogos`, `/classificacao` e `/admin/entrar`; entre com `ADMIN_PASSWORD` e verifique uma partida. Alterações em variáveis de ambiente só valem após novo deploy.

**Alternativa pela CLI, sem conectar o Git:** depois das etapas 1 e 2, instale a CLI e faça login. `vercel link` cria ou vincula o projeto sem publicá-lo. No projeto vinculado, adicione as duas variáveis de Production quando o prompt pedir seus valores; use a mesma URL pooled do passo 3. Então publique:

```sh
npm install -g vercel
vercel login
vercel link
vercel env add DATABASE_URL production
vercel env add ADMIN_PASSWORD production
vercel --prod
```

Não cole senhas ou URLs em argumentos de comando, arquivos versionados ou conversas. A Vercel detecta Next.js e usa o build nativo. O [Neon recomenda](https://neon.com/docs/guides/serverless-connection-pooling) URL pooled para tráfego serverless e URL direta para migrations; o cliente Postgres usa no máximo 2 conexões por instância Vercel, timeout ocioso de 10 s e `prepare: false`. A [Vercel recomenda](https://vercel.com/docs/functions/configuring-functions/region) executar a Function perto do banco; [a lista de regiões](https://vercel.com/docs/regions) inclui `gru1`.

## Verificação

`pnpm build`, `pnpm lint` e `pnpm test`. Os testes do sorteio usam `node:test` executado por `tsx`, pois permitem testar TypeScript sem adicionar uma estrutura de testes pesada.

### Testes de navegador

A suíte usa Playwright (Chromium) para exercitar os formulários e a classificação como aparecem para uma pessoa. Ela cria um banco PostgreSQL exclusivo com nome aleatório, aplica as migrations, inicia o Next.js em uma porta livre e apaga o banco ao terminar, inclusive quando um teste falha. Não usa nem apaga o banco configurado em `.env.local`.

Em uma máquina limpa, instale Node.js 22, pnpm 11 e PostgreSQL 17. No macOS com Homebrew, inicie o servidor local com `/opt/homebrew/bin/pg_ctl -D /opt/homebrew/var/postgresql@17 -l /tmp/torneio-vsj-postgres.log start`. O usuário local do Postgres precisa ter permissão de criar bancos. Depois, no diretório do projeto:

```sh
pnpm install
pnpm exec playwright install chromium
pnpm test:e2e
```

O comando se conecta por padrão a `postgresql://localhost:5432/postgres` para criar o banco descartável. Se a conexão local exige outro usuário, senha ou porta, defina `E2E_PG_URL` como URL de um banco de manutenção existente, por exemplo `E2E_PG_URL=postgresql://usuario:senha@localhost:5432/postgres pnpm test:e2e`. Não aponte `E2E_PG_URL` para um banco remoto ou compartilhado: o usuário precisa poder criar e excluir bancos. A suíte roda com um worker para manter os cenários isolados e valida cadastro de jogadores, acesso admin, lançamento e remoção de gols e os três critérios de desempate.

### Playwright no Neon

Com o Neon CLI autenticado e `.env.local` preenchido, execute `E2E_NEON=1 pnpm test:e2e`. O executor cria uma branch Neon temporária a partir de `production`, usa a URL pooled dessa branch para a aplicação e os testes, e remove a branch ao terminar, inclusive após falha. As operações de `TRUNCATE` dos testes ficam restritas a essa branch. A branch `production` nunca é truncada. A opção `E2E_SPEC=scripts/simulation.spec.ts` roda a simulação completa da interface em uma branch igualmente temporária: `E2E_NEON=1 E2E_SPEC=scripts/simulation.spec.ts pnpm test:e2e`.

Para medir o runtime de Workers (alternativa histórica) com dados da simulação, rode a simulação com `E2E_KEEP_BRANCH=1`, anote apenas o **nome** da branch criado pelo executor e execute `node scripts/profile-neon.mjs <nome-da-branch>`. Depois, remova a branch com `neon branches delete <nome-da-branch> --project-id autumn-pond-21681417`. A opção de manter a branch serve somente para esta medição temporária. O perfil usa `wrangler dev` e a binding local do Hyperdrive apontando para essa branch, sem deploy.

### Frescor do cache no alvo Vercel

`E2E_NEON=1 E2E_VERCEL_CACHE=1 pnpm test:e2e` cria uma branch Neon descartável, faz `pnpm build` e `next start` com a configuração Vercel, aquece placar e classificação, lança um gol no admin e exige **1×0 na visita pública seguinte**. Após encerrar a partida, exige **1 gol pró na classificação na visita seguinte**. A branch temporária é removida no fim. Não precisa de conta Vercel nem de recursos Cloudflare para essa prova local.
