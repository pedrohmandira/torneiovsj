import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { randomUUID } from 'node:crypto';
import { cp, mkdtemp, rm, symlink } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import postgres from 'postgres';

const maintenanceUrl = new URL(process.env.E2E_PG_URL || 'postgresql://localhost:5432/postgres');
const dbName = `torneio_vsj_e2e_${randomUUID().replaceAll('-', '')}`;
const testUrl = new URL(maintenanceUrl);
testUrl.pathname = `/${dbName}`;
const env = { ...process.env, DATABASE_URL: testUrl.href, ADMIN_PASSWORD: `e2e-${randomUUID()}` };
const admin = postgres(maintenanceUrl.href, { max: 1 });
let app;
let appDir;

function run(command, args, extraEnv = env) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit', env: extraEnv });
    child.on('error', reject);
    child.on('exit', code => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}`)));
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
try {
  console.log(`Creating disposable database ${dbName}`);
  await admin.unsafe(`CREATE DATABASE "${dbName}"`);
  await run('pnpm', ['db:migrate']);
  const port = await freePort();
  const baseUrl = `http://localhost:${port}`;
  appDir = await mkdtemp(join(tmpdir(), 'torneio-vsj-e2e-app-'));
  await cp(resolve('.'), appDir, { recursive: true, filter: source => {
    const name = source.split('/').at(-1);
    return !name.startsWith('.env') && !['.git', '.next', '.open-next', '.wrangler', 'node_modules', 'test-results'].includes(name);
  } });
  await symlink(resolve('node_modules'), join(appDir, 'node_modules'), 'dir');
  app = spawn(process.execPath, [resolve('node_modules/next/dist/bin/next'), 'dev', '-p', String(port), '-H', '127.0.0.1'], {
    cwd: appDir, env: { ...env, PORT: String(port) }, stdio: 'inherit', detached: true,
  });
  await ready(`http://127.0.0.1:${port}`);
  await run('pnpm', ['exec', 'playwright', 'test'], { ...env, E2E_BASE_URL: baseUrl });
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  if (app?.pid) {
    try { process.kill(-app.pid, 'SIGTERM'); } catch { /* already stopped */ }
  }
  try {
    await admin.unsafe(`DROP DATABASE IF EXISTS "${dbName}" WITH (FORCE)`);
    console.log(`Dropped disposable database ${dbName}`);
  } catch (error) { failed = true; console.error(error); }
  if (appDir) await rm(appDir, { recursive: true, force: true });
  await admin.end();
}
if (failed) process.exitCode = 1;
