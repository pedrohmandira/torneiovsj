# Torneio Vila São João

Aplicação de inscrição e sorteio para o torneio de futebol society de 27 de dezembro de 2026.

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

As duas consultas devem mostrar `citext` e o CHECK `matches_penalties_valid`. Para recomeçar do zero, pare o aplicativo, execute `/opt/homebrew/bin/dropdb torneio_vsj`, `/opt/homebrew/bin/createdb torneio_vsj` e `pnpm db:migrate`. Isso apaga todas as inscrições, times, partidas e gols locais. O arquivo `.env.local` é ignorado pelo Git.

`ADMIN_PASSWORD` é a senha única da organização. Use uma senha longa, exclusiva e aleatória. Ela assina o cookie da sessão; trocar a senha encerra todas as sessões existentes. A entrada fica em `/admin/entrar`. Nunca publique `.env.local` nem coloque a senha no código.

## Banco e migrations

O schema está em `src/db/schema.ts`. Depois de uma alteração, use `pnpm db:generate` e revise o SQL em `drizzle/`. Aplique as migrations com `pnpm db:migrate` em cada ambiente. A migration inicial ativa `citext` no Postgres, garantindo que dois nomes iguais com letras maiúsculas diferentes não entrem no mesmo torneio. O seed do torneio também está na migration inicial.

As telas de administração gerenciam partidas, gols e goleiros por partida. Gols contra são marcados em `is_own_goal` e excluídos da artilharia.

## Publicar no Cloudflare Workers com Neon

O aplicativo usa o adaptador OpenNext para rodar o Next.js no Workers. O Hyperdrive é uma conexão com pool para um Postgres externo; ele **não** cria o banco. O plano gratuito do Workers limita cada requisição a 10 ms de CPU. As medições locais em `docs/cloudflare-cpu.md` mostram que algumas rotas chegam ou ultrapassam esse limite: acompanhe os erros `exceededCpu` depois de publicar e considere o plano pago se ocorrerem. O plano gratuito do Hyperdrive permite até 100.000 consultas por dia.

1. Crie contas no [Neon](https://console.neon.tech/) e no [Cloudflare](https://dash.cloudflare.com/). No Neon, crie um projeto e um banco Postgres. Em **Connection Details**, selecione o banco e a role, **desmarque Connection pooling** e copie a URL de conexão direta com SSL. Guarde a URL em local seguro. O Hyperdrive fará o pooling. Instale Node.js 22 e pnpm 11 no computador de publicação e execute `pnpm install` neste diretório.
2. Entre na Cloudflare pelo terminal com `pnpm exec wrangler login`. No terminal, carregue a URL do Neon sem gravá-la no repositório:

   ```sh
   read -s 'NEON_DATABASE_URL?Cole a URL direta do Neon: '
   echo
   export NEON_DATABASE_URL
   ```

3. Crie o Hyperdrive apontando para o Neon, com **cache de consultas desligado**. Isso é necessário porque o Hyperdrive não invalida SELECTs em cache depois de um gol ou outra escrita:

   ```sh
   pnpm exec wrangler hyperdrive create torneio-vsj --connection-string="$NEON_DATABASE_URL" --caching-disabled
   ```

   Copie o `id` exibido e substitua `REPLACE_WITH_HYPERDRIVE_ID` em `wrangler.jsonc`. Se a configuração já existir e o cache estiver ativo, use `pnpm exec wrangler hyperdrive update ID --caching-disabled`.
4. Aplique as migrations no banco do Neon antes de publicar:

   ```sh
   DATABASE_URL="$NEON_DATABASE_URL" pnpm db:migrate
   unset NEON_DATABASE_URL
   ```

   Não rode `db:generate` no deploy. As migrations já estão versionadas.
5. Publique com `pnpm deploy`. O primeiro deploy cria o Worker `torneio-vila-sao-joao`. Em seguida, defina a senha de administração como **secret do Worker**:

   ```sh
   pnpm exec wrangler secret put ADMIN_PASSWORD
   ```

   O comando pedirá a senha sem mostrá-la. Use uma senha longa, exclusiva e aleatória. O secret é lido em tempo de execução; não configure `DATABASE_URL` no Worker, pois a conexão de produção vem da binding `HYPERDRIVE`. Após definir o secret, teste a página inicial, uma inscrição e `/admin/entrar` no endereço exibido pelo deploy.

Para experimentar o runtime de Workers **sem publicar**, mantenha o Postgres local ligado, aplique `pnpm db:migrate`, defina `CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE` com sua URL local (com usuário e senha, se necessário) e execute `pnpm preview`. Exemplo: `export CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE='postgresql://usuario:senha@localhost:5432/torneio_vsj'`. Nesse modo a binding conecta diretamente ao banco local, sem o pool ou cache real do Hyperdrive. `pnpm dev` continua usando `DATABASE_URL` de `.env.local` no Next.js tradicional.

Fontes: [OpenNext](https://opennext.js.org/cloudflare/get-started), [Hyperdrive com Neon](https://developers.cloudflare.com/hyperdrive/examples/connect-to-postgres/postgres-database-providers/neon/), [cache do Hyperdrive](https://developers.cloudflare.com/hyperdrive/concepts/query-caching/) e [limites do Workers](https://developers.cloudflare.com/workers/platform/limits/).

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

O comando se conecta por padrão a `postgresql://localhost:5432/postgres` para criar o banco descartável. Se a conexão local exige outro usuário, senha ou porta, defina `E2E_PG_URL` como URL de um banco de manutenção existente, por exemplo `E2E_PG_URL=postgresql://usuario:senha@localhost:5432/postgres pnpm test:e2e`. Não aponte `E2E_PG_URL` para um banco remoto ou compartilhado: o usuário precisa poder criar e excluir bancos. A suíte roda com um worker para manter os cenários isolados e valida inscrição, acesso admin, lançamento e remoção de gols e os três critérios de desempate.

### Playwright no Neon

Com o Neon CLI autenticado e `.env.local` preenchido, execute `E2E_NEON=1 pnpm test:e2e`. O executor cria uma branch Neon temporária a partir de `production`, usa a URL pooled dessa branch para a aplicação e os testes, e remove a branch ao terminar, inclusive após falha. As operações de `TRUNCATE` dos testes ficam restritas a essa branch. A branch `production` nunca é truncada. A opção `E2E_SPEC=scripts/simulation.spec.ts` roda a simulação completa da interface em uma branch igualmente temporária: `E2E_NEON=1 E2E_SPEC=scripts/simulation.spec.ts pnpm test:e2e`.

Para medir o runtime de Workers com dados da simulação, rode a simulação com `E2E_KEEP_BRANCH=1`, anote apenas o **nome** da branch criado pelo executor e execute `node scripts/profile-neon.mjs <nome-da-branch>`. Depois, remova a branch com `neon branches delete <nome-da-branch> --project-id autumn-pond-21681417`. A opção de manter a branch serve somente para esta medição temporária. O perfil usa `wrangler dev` e a binding local do Hyperdrive apontando para essa branch, sem deploy.
