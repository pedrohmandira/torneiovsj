import { spawn, execFileSync } from 'node:child_process';
import { config } from 'dotenv';
import postgres from 'postgres';
import WebSocket from 'ws';

config({ path: '.env.local' });
const branch = process.argv[2];
if (!/^e2e-[a-f0-9]{16}$/.test(branch)) throw new Error('Expected disposable E2E branch name');
const connectionString = execFileSync('neon', ['connection-string', branch, '--project-id', 'autumn-pond-21681417', '--pooled'], { encoding: 'utf8' }).trim();
const sql = postgres(connectionString, { max: 1 });
const [match] = await sql`select id from matches order by "order" limit 1`;
await sql.end();
const payload = `v1.${Date.now() + 3600_000}`;
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(process.env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
const signature = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))), b => b.toString(16).padStart(2, '0')).join('');
const cookie = `vsj_admin=${payload}.${signature}`;
const worker = spawn('pnpm', ['exec', 'wrangler', 'dev', '--local', '--port', '8787', '--inspector-port', '9229', '--var', `ADMIN_PASSWORD:${process.env.ADMIN_PASSWORD}`], {
  env: { ...process.env, CLOUDFLARE_HYPERDRIVE_LOCAL_CONNECTION_STRING_HYPERDRIVE: connectionString },
  stdio: ['ignore', 'pipe', 'pipe'], detached: true,
});
worker.stdout.resume(); worker.stderr.resume();
async function waitFor(url, attempts = 90) {
  for (let i = 0; i < attempts; i++) {
    try { const r = await fetch(url); if (r.ok) return r; } catch { /* booting */ }
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error(`Runtime unavailable at ${new URL(url).origin}`);
}
let ws;
try {
  await waitFor('http://127.0.0.1:8787/');
  const targets = await (await waitFor('http://127.0.0.1:9229/json')).json();
  ws = new WebSocket(targets[0].webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.once('open', resolve); ws.once('error', () => reject(new Error('Inspector WebSocket unavailable'))); });
  let nextId = 0;
  const pending = new Map();
  ws.on('message', data => { const message = JSON.parse(String(data)); if (message.id && pending.has(message.id)) { pending.get(message.id)(message); pending.delete(message.id); } });
  const command = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++nextId;
    pending.set(id, message => message.error ? reject(new Error(`${method} failed`)) : resolve(message.result));
    ws.send(JSON.stringify({ id, method, params }));
  });
  await command('Profiler.enable');
  await command('Profiler.setSamplingInterval', { interval: 100 });
  const routes = ['/', '/times', '/classificacao', '/artilharia', '/premiacao', '/jogos', `/jogos/${match.id}`, `/admin/jogos/${match.id}`];
  for (const route of routes) {
    const results = [];
    for (let i = 0; i < 12; i++) {
      await command('Profiler.start');
      const start = performance.now();
      const response = await fetch(`http://127.0.0.1:8787${route}`, { redirect: 'manual', headers: route.startsWith('/admin/') ? { cookie } : {} });
      await response.arrayBuffer();
      const elapsed = performance.now() - start;
      const profile = await command('Profiler.stop');
      results.push({ cpuMs: Math.round((profile.profile.samples?.length ?? 0) * 0.1 * 10) / 10, totalMs: Math.round(elapsed), status: response.status });
    }
    const warm = results.slice(2);
    const median = key => [...warm].map(x => x[key]).sort((a, b) => a - b)[4];
    console.log(JSON.stringify({ route, first: results.slice(0, 2), cpuRange: [Math.min(...warm.map(x => x.cpuMs)), Math.max(...warm.map(x => x.cpuMs))], cpuMedian: median('cpuMs'), totalRange: [Math.min(...warm.map(x => x.totalMs)), Math.max(...warm.map(x => x.totalMs))], totalMedian: median('totalMs'), over10: results.filter(x => x.cpuMs > 10).length, statuses: [...new Set(results.map(x => x.status))] }));
  }
} finally {
  ws?.close();
  if (worker.pid) { try { process.kill(-worker.pid, 'SIGTERM'); } catch { /* already stopped */ } }
}
