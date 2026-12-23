// Capturas do redesign contra banco local descartável, nunca produção.
import { chromium } from '@playwright/test';
import postgres from 'postgres';
import { mkdir } from 'node:fs/promises';
const base = process.env.CAPTURE_BASE_URL;
const database = process.env.DATABASE_URL;
if (!base?.startsWith('http://localhost:') || !/^postgresql?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?\/torneio_vsj_redesign_[a-z0-9]+$/.test(database ?? '')) throw new Error('Use servidor e banco locais de redesign');
const db = postgres(database);
const [{id:gameId}] = await db`SELECT id FROM matches ORDER BY "order" LIMIT 1`;
await mkdir('docs/redesign-sofascore', {recursive:true});
const browser = await chromium.launch({headless:true});
const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const routes = [
  ['inicio','/'],['sorteio','/sorteio'],['times','/times'],['jogos','/jogos'],['jogo','/jogos/'+gameId],
  ['classificacao','/classificacao'],['artilharia','/artilharia'],['premiacao','/premiacao'],
  ['admin-entrar','/admin/entrar']
];
const style='nextjs-portal { display:none !important; }';
const capture = async (name,path,width,height) => {
  await page.setViewportSize({width,height});
  await page.goto(base+path,{waitUntil:'networkidle'});
  await page.screenshot({path:`docs/redesign-sofascore/${name}-${width}x${height}.png`,fullPage:true,style});
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
  if (overflow) throw new Error(`Rolagem horizontal em ${path} ${width}px`);
  console.log(`${name} ${width}x${height}`);
};
try {
  for (const [name,path] of routes) for (const [w,h] of [[1440,900],[390,844]]) await capture(name,path,w,h);
  await page.setViewportSize({width:1440,height:900});
  await page.goto(base+'/admin/entrar');
  await page.locator('input[name=password]').fill('captura-redesign');
  await page.getByRole('button',{name:'Entrar'}).click();
  await page.waitForURL('**/admin/jogadores');
  const adminRoutes = [['admin-jogadores','/admin/jogadores'],['admin-sorteio','/admin/sorteio'],['admin-jogos','/admin/jogos'],['admin-jogo','/admin/jogos/'+gameId]];
  for (const [name,path] of adminRoutes) for (const [w,h] of [[1440,900],[390,844]]) await capture(name,path,w,h);
  await page.setViewportSize({width:1920,height:1080});
  await page.goto(base+'/sorteio',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Velocidade: normal'}).click();
  await page.getByRole('button',{name:'Iniciar',exact:true}).click();
  await page.waitForFunction(() => Number(document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')) >= 20,null,{timeout:30000});
  await page.waitForTimeout(500);
  await page.screenshot({path:'docs/redesign-sofascore/sorteio-meio-1920x1080.png',style});
  await page.getByRole('button',{name:'Pular para o resultado'}).click();
  await page.screenshot({path:'docs/redesign-sofascore/sorteio-final-1920x1080.png',style});
  console.log('sorteio meio/final 1920x1080');
  await page.goto(base+'/admin/sorteio/teste?count=8&groupCount=2&seed=captura-teste',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:'Pular para o resultado'}).click();
  await page.screenshot({path:'docs/redesign-sofascore/sorteio-teste-1920x1080.png',style});
  console.log('sorteio teste 1920x1080');
  await db`UPDATE tournaments SET status='times_sorteados' WHERE id='00000000-0000-4000-8000-000000000001'`;
  for (const [w,h] of [[1440,900],[390,844]]) await capture('admin-sorteio-editavel','/admin/sorteio',w,h);
  await db`TRUNCATE teams, draws CASCADE`;
  await db`UPDATE tournaments SET status='inscricoes' WHERE id='00000000-0000-4000-8000-000000000001'`;
  for (const [w,h] of [[1440,900],[390,844]]) {
    await capture('admin-sorteio-antes','/admin/sorteio',w,h);
    await capture('admin-jogadores-aberto','/admin/jogadores',w,h);
  }
  await page.goto(base+'/admin/jogadores',{waitUntil:'networkidle'});
  await page.getByRole('button',{name:/^Editar /}).first().click();
  await page.screenshot({path:'docs/redesign-sofascore/admin-jogadores-edicao-390x844.png',fullPage:true,style});
  console.log('admin aberto, pré-sorteio e edição');
} finally { await browser.close(); await db.end(); }
