import { config } from 'dotenv';
import postgres from 'postgres';

config({ path: '.env.local' });
const base = process.argv[2] || 'http://127.0.0.1:3000';
const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false });
const [match] = await sql`select id from matches order by "order" limit 1`;
await sql.end();
const payload = `v1.${Date.now() + 3600_000}`;
const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(process.env.ADMIN_PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
const signature = Array.from(new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload))), b => b.toString(16).padStart(2, '0')).join('');
const cookie = `vsj_admin=${payload}.${signature}`;
const routes = ['/', '/times', '/classificacao', '/artilharia', '/premiacao', '/jogos', '/admin/entrar', '/admin/jogadores', '/admin/jogos'];
if (match) routes.push(`/jogos/${match.id}`, `/admin/jogos/${match.id}`);
for (const route of routes) {
  const times = [];
  const statuses = [];
  for (let i = 0; i < 6; i++) {
    const start = performance.now();
    const response = await fetch(new URL(route, base), { redirect: 'manual', headers: route.startsWith('/admin/') && route !== '/admin/entrar' ? { cookie } : {} });
    await response.arrayBuffer();
    times.push(Math.round(performance.now() - start));
    statuses.push(response.status);
  }
  const warm = times.slice(1).sort((a, b) => a - b);
  console.log(JSON.stringify({ route: route.includes(match?.id) ? route.replace(match.id, '[id]') : route, firstMs: times[0], warmMedianMs: warm[2], warmRangeMs: [warm[0], warm[4]], statuses: [...new Set(statuses)] }));
}
