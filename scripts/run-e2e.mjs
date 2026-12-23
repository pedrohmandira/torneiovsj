import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import postgres from 'postgres';
import { config } from 'dotenv';

if (process.env.E2E_NEON === '1') config({ path: '.env.local' });
const neonMode = process.env.E2E_NEON === '1';
const workerCacheMode = process.env.E2E_WORKER_CACHE === '1';
const vercelCacheMode = process.env.E2E_VERCEL_CACHE === '1';
const branchName = `e2e-${randomUUID().replaceAll('-', '').slice(0, 16)}`;
const maintenanceUrl = neonMode ? null : new URL(process.env.E2E_PG_URL || 'postgresql://localhost:5432/postgres');
const dbName = `torneio_vsj_e2e_${randomUUID().replaceAll('-', '')}`;
const testUrl = maintenanceUrl ? new URL(maintenanceUrl) : null;
if (testUrl) testUrl.pathname = `/${dbName}`;
const env = { ...process.env, ...(testUrl ? { DATABASE_URL: testUrl.href } : {}), ADMIN_PASSWORD: `e2e-${randomUUID()}` };
const admin = maintenanceUrl ? postgres(maintenanceUrl.href, { max: 1 }) : null;
let app;
let appDir;

function run(command, args, extraEnv = env, cwd) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', env: extraEnv, cwd });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}`)));
  });
}
function capture(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { env: process.env, stdio: ['ignore', 'pipe', 'pipe'] });
    let output = '';
    child.stdout.on('data', chunk => { output += chunk; });
    // Neon may include credentials in diagnostics; never print stderr.
    child.stderr.resume();
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve(output.trim()) : reject(new Error(`${command} failed with exit ${code}`)));
  });
}
async function freePort() {
  const server = createServer();
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}
async function ready(url) {
  for (let attempt = 0; attempt < 90; attempt++) {
    if (app.exitCode !== null) throw new Error('Next.js stopped before becoming ready');
    try { if ((await fetch(url)).ok) return; } catch { /* starting */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error('Next.js did not become ready');
}

let failed = false;
let branchCreated = false;
try {
  if (neonMode) {
    if (!process.env.DATABASE_URL_UNPOOLED) throw new Error('DATABASE_URL_UNPOOLED is required for E2E_NEON');
    await capture('neon', ['branches', 'create', '--project-id', 'autumn-pond-21681417', '--parent', 'production', '--name', branchName, '--no-secrets']);
    branchCreated = true;
    env.DATABASE_URL = await capture('neon', ['connection-string', branchName, '--project-id', 'autumn-pond-21681417', '--pooled']);
    console.log(`Created disposable Neon branch ${branchName}`);
    await run('pnpm', ['db:migrate'], env);
    if (workerCacheMode || vercelCacheMode) {
      const seedDb = postgres(env.DATABASE_URL, { max: 1 });
      const tournamentId = '00000000-0000-4000-8000-000000000001';
      await seedDb`TRUNCATE players, teams CASCADE`;
      const home = randomUUID(), away = randomUUID(), scorer = randomUUID(), opponent = randomUUID();
      const gameId = randomUUID(), earlierId = randomUUID();
      await seedDb`INSERT INTO teams (id, tournament_id, name, color) VALUES (${home}, ${tournamentId}, 'Time Zeta', '#123456'), (${away}, ${tournamentId}, 'Time Alfa', '#654321')`;
      await seedDb`INSERT INTO players (id, tournament_id, name, eligibility) VALUES (${scorer}, ${tournamentId}, 'Jogador Zeta', 'morador'), (${opponent}, ${tournamentId}, 'Jogador Alfa', 'morador')`;
      await seedDb`INSERT INTO team_players (team_id, player_id) VALUES (${home}, ${scorer}), (${away}, ${opponent})`;
      await seedDb`INSERT INTO matches (id, tournament_id, stage, home_team_id, away_team_id, status, "order") VALUES (${earlierId}, ${tournamentId}, 'grupo', ${home}, ${away}, 'encerrada', 1), (${gameId}, ${tournamentId}, 'grupo', ${home}, ${away}, 'em_andamento', 2)`;
      await seedDb`UPDATE tournaments SET status = 'em_andamento' WHERE id = ${tournamentId}`;
      await seedDb.end();
      env.E2E_GAME_ID = gameId;
    }
  } else {
    console.log(`Creating disposable database ${dbName}`);
    await admin.unsafe(`CREATE DATABASE "${dbName}"`);
    await run('pnpm', ['db:migrate']);
  }
  const port = await freePort();
  const baseUrl = `http://localhost:${port}`;
  if (workerCacheMode) await run('pnpm', ['build:worker']);
  appDir = await mkdtemp(join(tmpdir(), 'torneio-vsj-e2e-app-'));
  if (!workerCacheMode) {
  await cp(resolve('.'), appDir, { recursive: true, filter: source => {
    const name = source.split('/').at(-1);
    return !name.startsWith('.env') && !['.git', '.next', '.open-next', '.wrangler', 'node_modules', 'test-results'].includes(name);
  } });
  await symlink(resolve('node_modules'), join(appDir, 'node_modules'), 'dir');
  if (vercelCacheMode) await run('pnpm', ['build'], { ...env, VERCEL: '1' }, appDir);
  }
  app = workerCacheMode
    ? spawn('pnpm', ['exec', 'wrangler', 'dev', '--local', '--port', String(port), '--var', `ADMIN_PASSWORD:${env.ADMIN_PASSWORD}`], { env: { ...env, CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: env.DATABASE_URL }, stdio: ['ignore', 'pipe', 'pipe'], detached: true })
    : spawn(process.execPath, [resolve('node_modules/next/dist/bin/next'), vercelCacheMode ? 'start' : 'dev', '-p', String(port), '-H', '127.0.0.1'], {
        cwd: appDir, env: { ...env, PORT: String(port), ...(vercelCacheMode ? { VERCEL: '1' } : {}) }, stdio: 'inherit', detached: true,
      });
  if (workerCacheMode) { app.stdout.resume(); app.stderr.resume(); }
  await ready(`http://127.0.0.1:${port}`);
  await run('pnpm', ['exec', 'playwright', 'test', ...(workerCacheMode || vercelCacheMode ? ['e2e/cache.spec.ts'] : process.env.E2E_SPEC ? [process.env.E2E_SPEC] : [])], { ...env, E2E_BASE_URL: baseUrl });
  if (vercelCacheMode) await run('node', ['scripts/profile-vercel.mjs', baseUrl], env);
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  if (app?.pid) {
    try { process.kill(-app.pid, 'SIGTERM'); } catch { /* already stopped */ }
  }
  try {
    if (neonMode) {
      if (branchCreated && process.env.E2E_KEEP_BRANCH !== '1') {
        await capture('neon', ['branches', 'delete', branchName, '--project-id', 'autumn-pond-21681417']);
        console.log(`Deleted disposable Neon branch ${branchName}`);
      }
    } else {
      await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
      console.log(`Dropped disposable database ${dbName}`);
    }
  } catch (error) { failed = true; console.error(error); }
  if (appDir) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try { await rm(appDir, { recursive: true, force: true }); break; }
      catch (error) {
        if (attempt === 4) throw error;
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }
  if (admin) await admin.end();
}
if (failed) process.exitCode = 1;
