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

## Deploy na Vercel com Neon

1. Crie o Postgres no Neon e copie a URL de conexão com SSL.
2. Configure `DATABASE_URL` e `ADMIN_PASSWORD` como variáveis de ambiente no projeto Vercel, para produção e preview conforme necessário.
3. Aplique as migrations no banco de produção com `DATABASE_URL` definido no terminal: `pnpm db:migrate`.
4. Importe o repositório na Vercel. O build usa `pnpm build`.

Não rode `db:generate` durante o deploy. As migrations ficam versionadas. Antes de colocar o link no grupo, teste uma inscrição e o acesso à administração no ambiente publicado.

## Verificação

`pnpm build`, `pnpm lint` e `pnpm test`. Os testes do sorteio usam `node:test` executado por `tsx`, pois permitem testar TypeScript sem adicionar uma estrutura de testes pesada.
