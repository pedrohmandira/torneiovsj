import { randomUUID } from 'node:crypto';
import { expect, test, type Page } from '@playwright/test';
import postgres from 'postgres';

const tournamentId = '00000000-0000-4000-8000-000000000001';
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });

test.afterAll(async () => { await sql.end(); });
test.beforeEach(async () => {
  await sql`TRUNCATE players, teams CASCADE`;
  await sql`UPDATE tournaments SET status = 'inscricoes' WHERE id = ${tournamentId}`;
});

async function login(page: Page) {
  await page.goto('/admin/jogadores');
  await expect(page).toHaveURL(/\/admin\/entrar/);
  await page.locator('[name=password]').fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/jogadores/);
}

async function fixture() {
  const teamNames = ['Time Zeta', 'Time Alfa', 'Time C', 'Time D'];
  const teamIds = teamNames.map(() => randomUUID());
  const playerIds = teamNames.map(() => randomUUID());
  for (let i = 0; i < teamNames.length; i++) {
    await sql`INSERT INTO teams (id, tournament_id, name, color) VALUES (${teamIds[i]}, ${tournamentId}, ${teamNames[i]}, '#123456')`;
    await sql`INSERT INTO players (id, tournament_id, name, eligibility) VALUES (${playerIds[i]}, ${tournamentId}, ${`Jogador ${i + 1}`}, 'morador')`;
    await sql`INSERT INTO team_players (team_id, player_id) VALUES (${teamIds[i]}, ${playerIds[i]})`;
  }
  await sql`UPDATE tournaments SET status = 'em_andamento' WHERE id = ${tournamentId}`;
  return { teamNames, teamIds, playerIds };
}

async function match(teamIds: string[], home: number, away: number, homeScore = 0, awayScore = 0, status = 'encerrada') {
  const id = randomUUID();
  const [{ order }] = await sql`SELECT COALESCE(MAX("order"), 0) + 1 AS "order" FROM matches`;
  await sql`INSERT INTO matches (id, tournament_id, stage, home_team_id, away_team_id, status, home_score, away_score, "order")
    VALUES (${id}, ${tournamentId}, 'grupo', ${teamIds[home]}, ${teamIds[away]}, ${status}, ${homeScore}, ${awayScore}, ${order})`;
  return id;
}

async function addGoal(page: Page, team: string, player: string) {
  const before = await page.locator('.goal-list li').count();
  await page.getByRole('button', { name: `Gol para o ${team}` }).click();
  await page.locator('.goal-picker').getByRole('button', { name: player, exact: true }).click();
  await expect(page.locator('.goal-list li')).toHaveCount(before + 1);
  await expect(page.locator('body')).not.toContainText('Failed query');
}

test('somente admin cadastra, nome duplicado é recusado e a inscrição pública não existe', async ({ page }) => {
  await page.goto('/inscricao');
  await expect(page.getByText('This page could not be found.')).toBeVisible();
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'Quero participar' })).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Vila São João Futebol Clube' })).toHaveCount(1);
  await expect(page.locator('main img')).toHaveAttribute('alt', 'Escudo do Vila São João Futebol Clube');
  await expect(page.locator('main')).not.toContainText('Quem já entrou');
  await expect(page.locator('main')).not.toContainText('Nenhum jogador cadastrado ainda.');
  await page.screenshot({ path: '/tmp/home3/home-desktop.png', fullPage: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: '/tmp/home3/home-390.png', fullPage: true });
  await page.setViewportSize({ width: 1280, height: 720 });
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('main')).toContainText('Cadastre apenas moradores da Vila São João ou participantes do rachão de segunda.');
  const addForm = page.locator('form').filter({ has: page.getByRole('button', { name: 'Adicionar à lista' }) });
  await expect(addForm.locator('input')).toHaveCount(2);
  await expect(addForm.getByRole('checkbox', { name: 'É goleiro' })).not.toBeChecked();
  await page.screenshot({ path: '/tmp/player-form-390.png', fullPage: true, style: 'nextjs-portal { visibility: hidden !important }' });
  await addForm.locator('[name=name]').fill('Maria da Silva');
  await page.getByRole('button', { name: 'Adicionar à lista' }).click();
  await expect(page.getByRole('status')).toContainText('Jogador adicionado');
  await expect(addForm.locator('[name=name]')).toBeFocused();
  await expect(addForm.locator('[name=name]')).toHaveValue('');
  expect(await addForm.locator('[name=name]').evaluate(input => {
    const rect = input.getBoundingClientRect();
    return rect.top >= 0 && rect.bottom <= innerHeight;
  })).toBe(true);
  const [saved] = await sql`SELECT nickname, phone, eligibility, is_goalkeeper FROM players WHERE name = 'Maria da Silva'`;
  expect(saved).toEqual({ nickname: null, phone: null, eligibility: null, is_goalkeeper: false });
  await expect(page.locator('.admin-player')).toContainText(['Maria da Silva']);
  await page.locator('.admin-player').first().locator('summary').click();
  const editForm = page.locator('.admin-player form').first();
  await expect(editForm.locator('input:not([type=hidden])')).toHaveCount(2);
  await expect(editForm.locator('[name=name]')).toHaveValue('Maria da Silva');
  await expect(editForm.getByRole('checkbox', { name: 'É goleiro' })).not.toBeChecked();
  await page.screenshot({ path: '/tmp/player-edit-390.png', fullPage: true, style: 'nextjs-portal { visibility: hidden !important }' });
  await editForm.getByRole('checkbox', { name: 'É goleiro' }).check();
  await editForm.getByRole('button', { name: 'Salvar alterações' }).click();
  await expect(page.getByRole('status')).toContainText('Jogador atualizado');
  const [updated] = await sql`SELECT eligibility, is_goalkeeper FROM players WHERE name = 'Maria da Silva'`;
  expect(updated).toEqual({ eligibility: null, is_goalkeeper: true });
  await addForm.locator('[name=name]').fill('João Souza');
  await page.getByRole('button', { name: 'Adicionar à lista' }).click();
  await expect(page.locator('.admin-player')).toHaveCount(2);
  await expect(addForm.locator('[name=name]')).toBeFocused();
  await addForm.locator('[name=name]').fill('maria da silva');
  await page.getByRole('button', { name: 'Adicionar à lista' }).click();
  await expect(page.locator('main [role=alert]')).toContainText('Esse nome já está na lista');
  await expect(page.locator('body')).not.toContainText('Failed query');
  await page.goto('/');
  await expect(page.locator('main img')).toHaveAttribute('alt', 'Escudo do Vila São João Futebol Clube');
  await expect(page.locator('main')).not.toContainText('Maria da Silva');
});

test('gol pelo botão do jogador, desfazer, remover e validar jogador vazio', async ({ page }) => {
  const { teamIds } = await fixture();
  const id = await match(teamIds, 0, 1, 0, 0, 'em_andamento');
  await login(page);
  await page.goto(`/admin/jogos/${id}`);
  await addGoal(page, 'Time Zeta', 'Jogador 1');
  await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', 'Placar 1 a 0');
  await expect(page.locator('.goal-list li')).toContainText(['Jogador 1']);
  await page.getByRole('button', { name: 'Desfazer último gol' }).click();
  await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', 'Placar 0 a 0');
  await expect(page.locator('.goal-list li')).toHaveCount(0);
  await addGoal(page, 'Time Zeta', 'Jogador 1');
  await addGoal(page, 'Time Alfa', 'Jogador 2');
  await page.getByRole('button', { name: 'Remover gol de Jogador 1' }).click();
  await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', 'Placar 0 a 1');
  await expect(page.locator('.goal-list li')).toHaveCount(1);
  await expect(page.locator('.goal-list li')).toContainText(['Jogador 2']);
  await page.getByRole('button', { name: 'Gol para o Time Zeta' }).click();
  await page.locator('.goal-picker form').evaluate((form: HTMLFormElement) => form.requestSubmit());
  await expect(page.locator('main [role=alert]').filter({ hasText: 'Escolha quem fez o gol.' })).toHaveCount(1);
  await expect(page.locator('body')).not.toContainText('Failed query');
});

test('dois toques rápidos no jogador enviam um gol só e mostram andamento sem salto', async ({ page }) => {
  const { teamIds } = await fixture();
  const id = await match(teamIds, 0, 1, 0, 0, 'em_andamento');
  await login(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/admin/jogos/${id}`);
  await page.getByRole('button', { name: 'Gol para o Time Zeta' }).click();
  const scorer = page.locator('.goal-picker').getByRole('button', { name: 'Jogador 1' });
  const before = await scorer.boundingBox();
  let release!: () => void;
  const held = new Promise<void>(resolve => { release = resolve; });
  let posts = 0;
  await page.route(`**/admin/jogos/${id}*`, async route => {
    if (route.request().method() === 'POST') { posts++; await held; }
    await route.continue();
  });
  await scorer.evaluate((button: HTMLButtonElement) => { button.click(); button.click(); });
  const pending = page.locator('.goal-picker button[aria-busy="true"]');
  await expect(pending).toBeDisabled();
  await expect(pending).toHaveAttribute('aria-label', 'Lançando gol…');
  await expect(pending.locator('[aria-live]')).toHaveText('Lançando gol…');
  const during = await pending.boundingBox();
  expect(during?.width).toBe(before?.width);
  expect(during?.height).toBe(before?.height);
  await pending.scrollIntoViewIfNeeded();
  await page.screenshot({ path: 'docs/pending-goal-390.png', fullPage: true, style: 'nextjs-portal { visibility: hidden !important }' });
  release();
  await expect(page.locator('.goal-list li')).toHaveCount(1);
  const [row] = await sql`SELECT count(*)::int AS count FROM goals WHERE match_id = ${id}`;
  expect(row.count).toBe(1);
  expect(posts).toBe(1);
});

test('duas administrações simultâneas conservam ambos os gols', async ({ page, browser }) => {
  const { teamIds } = await fixture();
  const id = await match(teamIds, 0, 1, 0, 0, 'em_andamento');
  const other = await browser.newPage();
  try {
    await Promise.all([login(page), login(other)]);
    await Promise.all([page.goto(`/admin/jogos/${id}`), other.goto(`/admin/jogos/${id}`)]);
    await Promise.all([
      page.getByRole('button', { name: 'Gol para o Time Zeta' }).click(),
      other.getByRole('button', { name: 'Gol para o Time Alfa' }).click(),
    ]);
    await Promise.all([
      page.locator('.goal-picker').getByRole('button', { name: 'Jogador 1' }).click(),
      other.locator('.goal-picker').getByRole('button', { name: 'Jogador 2' }).click(),
    ]);
    await Promise.all([expect(page.locator('.goal-list li')).toHaveCount(2), expect(other.locator('.goal-list li')).toHaveCount(2)]);
    const [row] = await sql`SELECT count(*)::int AS count FROM goals WHERE match_id = ${id}`;
    expect(row.count).toBe(2);
    await page.reload();
    await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', 'Placar 1 a 1');
  } finally { await other.close(); }
});

test('dois POSTs válidos idênticos no servidor ainda geram dois gols', async ({ page, browser }) => {
  const { teamIds } = await fixture();
  const id = await match(teamIds, 0, 1, 0, 0, 'em_andamento');
  const other = await browser.newPage();
  try {
    await Promise.all([login(page), login(other)]);
    await Promise.all([page.goto(`/admin/jogos/${id}`), other.goto(`/admin/jogos/${id}`)]);
    await Promise.all([
      page.getByRole('button', { name: 'Gol para o Time Zeta' }).click(),
      other.getByRole('button', { name: 'Gol para o Time Zeta' }).click(),
    ]);
    await Promise.all([
      page.locator('.goal-picker').getByRole('button', { name: 'Jogador 1' }).click(),
      other.locator('.goal-picker').getByRole('button', { name: 'Jogador 1' }).click(),
    ]);
    await Promise.all([expect(page.locator('.goal-list li')).toHaveCount(2), expect(other.locator('.goal-list li')).toHaveCount(2)]);
    const [row] = await sql`SELECT count(*)::int AS count FROM goals WHERE match_id = ${id}`;
    expect(row.count).toBe(2);
  } finally { await other.close(); }
});

const cases = [
  { label: 'saldo', games: [[0, 1, 3, 0], [0, 2, 0, 1], [1, 3, 1, 0]], expected: { zeta: [3, 2, 3], alfa: [3, -2, 1] } },
  { label: 'gols pró', games: [[0, 1, 1, 2], [0, 2, 3, 2], [1, 3, 0, 1]], expected: { zeta: [3, 0, 4], alfa: [3, 0, 2] } },
  { label: 'confronto direto', games: [[0, 1, 1, 0], [0, 2, 0, 1], [1, 3, 1, 0]], expected: { zeta: [3, 0, 1], alfa: [3, 0, 1] } },
] as const;

for (const scenario of cases) test(`classificação desempata por ${scenario.label}`, async ({ page }) => {
  const { teamIds } = await fixture();
  for (const [home, away, homeScore, awayScore] of scenario.games) await match(teamIds, home, away, homeScore, awayScore);
  await page.goto('/classificacao');
  const rows = page.locator('.standings-table tbody tr');
  const visible = await rows.evaluateAll(trs => trs.map(tr => [...tr.querySelectorAll('td')].map(td => td.textContent?.trim())));
  const zeta = visible.find(row => row[0] === 'Time Zeta')!;
  const alfa = visible.find(row => row[0] === 'Time Alfa')!;
  const numbers = (row: (string | undefined)[]) => [Number(row[1]), Number(row[2]), Number(row[7])];
  expect(numbers(zeta)).toEqual(scenario.expected.zeta);
  expect(numbers(alfa)).toEqual(scenario.expected.alfa);
  expect(visible.findIndex(row => row[0] === 'Time Zeta')).toBeLessThan(visible.findIndex(row => row[0] === 'Time Alfa'));
  console.log(`${scenario.label}: esperado Zeta ${scenario.expected.zeta.join('/')} > Alfa ${scenario.expected.alfa.join('/')}; tela Zeta ${numbers(zeta).join('/')} > Alfa ${numbers(alfa).join('/')}`);
});
