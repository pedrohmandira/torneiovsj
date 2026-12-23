import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import postgres from 'postgres';
import { mkdir } from 'node:fs/promises';

const tournamentId = '00000000-0000-4000-8000-000000000001';
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(async () => { await sql.end(); });

test('do sorteio em dois grupos até o campeão, com números conferidos', async ({ page }) => {
  test.setTimeout(120_000);
  await sql`TRUNCATE players, teams CASCADE`;
  await sql`UPDATE tournaments SET status = 'inscricoes' WHERE id = ${tournamentId}`;
  for (let i = 0; i < 12; i++) await sql`INSERT INTO players (id, tournament_id, name, eligibility, is_goalkeeper, preferred_position) VALUES (${randomUUID()}, ${tournamentId}, ${`Pessoa ${String(i + 1).padStart(2, '0')}`}, 'morador', ${i < 6}, ${i < 6 ? 'goleiro' : 'linha'})`;
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/admin/entrar');
  await page.locator('[name=password]').fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/jogadores/, { timeout: 15000 });
  await page.goto('/admin/sorteio');
  await expect(page.getByRole('heading', { name: 'Sorteio dos times' })).toBeVisible();
  await page.locator('[name=count]').fill('6');
  await page.getByRole('button', { name: 'Escolher grupos' }).click();
  await page.locator('[name=groupCount]').selectOption('2');
  await expect(page.getByText('Prévia do sorteio')).toHaveCount(0);
  await page.getByRole('button', { name: 'Iniciar sorteio ao vivo' }).click();
  await expect(page).toHaveURL(/\/sorteio$/);
  await expect(page.getByRole('heading', { name: 'Sorteio ao vivo' })).toBeVisible();
  await mkdir('docs/sorteio-ao-vivo', { recursive: true });
  await page.getByRole('button', { name: 'Iniciar', exact: true }).click();
  await expect(page.locator('.draw-reveal strong')).toBeVisible({ timeout: 10000 });
  await expect.poll(async () => Number(await page.locator('.draw-progress').getAttribute('aria-valuenow')), { timeout: 30000 }).toBeGreaterThanOrEqual(5);
  await expect(page.locator('.draw-flight')).toBeVisible({ timeout: 4000 });
  const overlapsHighlight = await page.evaluate(() => {
    const chip = document.querySelector('.draw-flight')!.getBoundingClientRect();
    const name = document.querySelector('.draw-reveal strong')!.getBoundingClientRect();
    return chip.left < name.right && chip.right > name.left && chip.top < name.bottom && chip.bottom > name.top;
  });
  expect(overlapsHighlight).toBe(false);
  await page.getByRole('button', { name: 'Pausar' }).click();
  await expect(page.locator('.draw-flight')).toHaveCount(0);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/sorteio-ao-vivo/meio-1920x1080.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/sorteio-ao-vivo/meio-390x844.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'Continuar' }).click();
  await expect(page.locator('.draw-flight')).toBeVisible({ timeout: 4000 });
  await page.getByRole('button', { name: 'Pular para o resultado' }).click();
  await expect(page.locator('.draw-flight')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Grupos e elencos definidos' })).toBeVisible();
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/sorteio-ao-vivo/final-1920x1080.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/sorteio-ao-vivo/final-390x844.png' });
  await page.getByRole('button', { name: 'Assistir de novo' }).click();
  await page.getByRole('button', { name: 'Velocidade: normal' }).click();
  await expect(page.getByRole('heading', { name: 'Grupos e elencos definidos' })).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.draw-flight')).toHaveCount(0);
  const animatedTeams = await page.locator('.draw-team').evaluateAll(cards => cards.map(card => ({ name: card.querySelector('h3')?.textContent, players: [...card.querySelectorAll('li')].map(li => li.firstChild?.textContent) })));
  await page.goto('/times');
  await expect(page.locator('main')).toContainText('Código do sorteio (semente)');
  const publishedTeams = await page.locator('.team-card').evaluateAll(cards => cards.map(card => ({ name: card.querySelector('h2')?.textContent, players: [...card.querySelectorAll('li')].map(li => li.firstChild?.textContent) })));
  expect(animatedTeams.map(team => ({ ...team, players: team.players.sort() })).sort((a, b) => a.name!.localeCompare(b.name!))).toEqual(publishedTeams.map(team => ({ ...team, players: team.players.sort() })).sort((a, b) => a.name!.localeCompare(b.name!)));
  const teamRows = await sql<{ id: string; name: string; group_name: string }[]>`SELECT id, name, group_name FROM teams WHERE tournament_id = ${tournamentId} ORDER BY group_name, name`;
  expect(teamRows.map(row => row.group_name)).toEqual(['A', 'A', 'A', 'B', 'B', 'B']);
  const [draw] = await sql<{ seed: string; group_count: number }[]>`SELECT seed, group_count FROM draws WHERE tournament_id = ${tournamentId} ORDER BY created_at DESC LIMIT 1`;
  expect(draw.group_count).toBe(2);
  expect(draw.seed).toMatch(/^[a-f0-9-]{36}$/);
  await page.goto('/admin/jogos');
  await page.getByRole('button', { name: 'Gerar tabela de jogos' }).click();
  await expect(page).toHaveURL(/ok=Tabela/);
  const games = await sql<{ id: string; group_name: string; home_team_id: string; away_team_id: string }[]>`SELECT id, group_name, home_team_id, away_team_id FROM matches WHERE stage = 'grupo' ORDER BY "order"`;
  expect(games).toHaveLength(6);
  for (const group of ['A', 'B']) {
    const ranked = teamRows.filter(team => team.group_name === group);
    for (const game of games.filter(game => game.group_name === group)) {
      const home = ranked.findIndex(team => team.id === game.home_team_id);
      const away = ranked.findIndex(team => team.id === game.away_team_id);
      const winner = Math.min(home, away);
      const winnerScore = home + away === 1 ? 2 : home + away === 2 ? 1 : 3;
      const loserScore = home + away === 3 ? 1 : 0;
      const homeScore = home === winner ? winnerScore : loserScore;
      const awayScore = away === winner ? winnerScore : loserScore;
      await sql`UPDATE matches SET status = 'encerrada', home_score = ${homeScore}, away_score = ${awayScore} WHERE id = ${game.id}`;
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/classificacao');
  await expect(page.getByRole('heading', { name: 'Grupo A' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Grupo B' })).toBeVisible();
  for (const group of ['A', 'B']) {
    const rows = page.getByRole('region', { name: `Classificação do grupo ${group}` }).locator('tbody tr');
    const columns = page.getByRole('region', { name: `Classificação do grupo ${group}` }).locator('thead th');
    await expect(columns.nth(8)).toBeVisible();
    await expect(columns.nth(9)).toBeVisible();
    await expect(columns.nth(3)).toBeHidden();
    await expect(rows).toHaveCount(3);
    const actual = await rows.evaluateAll(items => items.map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent?.trim())));
    const ranked = teamRows.filter(team => team.group_name === group);
    expect(actual.map(row => row[0])).toEqual(ranked.map(team => team.name));
    expect(actual.map(row => [row[8], row[7], row[1]])).toEqual([['6', '+3', '2'], ['3', '0', '2'], ['0', '-3', '2']]);
  }
  await page.screenshot({ path: '/tmp/torneio-classificacao-390.png', fullPage: true, style: 'nextjs-portal { display: none !important; }' });
  await page.goto('/jogos');
  await expect(page.getByRole('heading', { name: 'Grupo A' })).toHaveCount(1);
  await expect(page.getByRole('heading', { name: 'Grupo B' })).toHaveCount(1);
  await expect(page.locator('#grupo-A .match-card')).toHaveCount(3);
  await expect(page.locator('#grupo-A .match-card').first()).not.toContainText('Grupo A');
  await page.screenshot({ path: '/tmp/torneio-jogos-390.png', fullPage: true, style: 'nextjs-portal { display: none !important; }' });
  await page.goto('/admin/jogos');
  await page.getByRole('button', { name: 'Gerar próxima fase do mata-mata' }).click();
  await expect(page).toHaveURL(/ok=Jogos/);
  const semis = await sql<{ id: string; home_team_id: string; away_team_id: string }[]>`SELECT id, home_team_id, away_team_id FROM matches WHERE stage = 'semifinal' ORDER BY "order"`;
  expect(semis).toHaveLength(2);
  expect([semis[0].home_team_id, semis[0].away_team_id]).toEqual([teamRows[0].id, teamRows[4].id]);
  expect([semis[1].home_team_id, semis[1].away_team_id]).toEqual([teamRows[3].id, teamRows[1].id]);
  await sql`UPDATE matches SET status = 'encerrada', home_penalties = 3, away_penalties = 2 WHERE id = ${semis[0].id}`;
  await sql`UPDATE matches SET status = 'encerrada', home_penalties = 1, away_penalties = 2 WHERE id = ${semis[1].id}`;
  await page.goto('/admin/jogos');
  await page.getByRole('button', { name: 'Gerar próxima fase do mata-mata' }).click();
  await expect(page).toHaveURL(/ok=Jogos/);
  const [final] = await sql<{ id: string; home_team_id: string; away_team_id: string }[]>`SELECT id, home_team_id, away_team_id FROM matches WHERE stage = 'final'`;
  expect([final.home_team_id, final.away_team_id]).toEqual([teamRows[0].id, teamRows[1].id]);
  await sql`UPDATE matches SET status = 'encerrada', home_score = 1, away_score = 0 WHERE id = ${final.id}`;
  await page.goto('/premiacao');
  await expect(page.locator('.award-grid section').nth(0).locator('.award-name')).toHaveText(teamRows[0].name);
  await expect(page.locator('.award-grid section').nth(1).locator('.award-name')).toHaveText(teamRows[1].name);
});

test('12 times em quatro grupos não antecipam o mata-mata', async ({ page }) => {
  await sql`TRUNCATE players, teams CASCADE`;
  await sql`UPDATE tournaments SET status = 'em_andamento' WHERE id = ${tournamentId}`;
  const ids: string[] = [];
  for (let i = 0; i < 12; i++) {
    const id = randomUUID();
    ids.push(id);
    await sql`INSERT INTO teams (id, tournament_id, name, color, group_name) VALUES (${id}, ${tournamentId}, ${`Time ${i + 1}`}, '#1B5FC9', ${'ABCD'[Math.floor(i / 3)]})`;
  }
  let order = 0;
  for (let group = 0; group < 4; group++) for (const [a, b] of [[0, 1], [0, 2], [1, 2]]) {
    await sql`INSERT INTO matches (tournament_id, stage, group_name, round, home_team_id, away_team_id, "order") VALUES (${tournamentId}, 'grupo', ${'ABCD'[group]}, ${++order % 3 || 3}, ${ids[group * 3 + a]}, ${ids[group * 3 + b]}, ${order})`;
  }
  await page.goto('/admin/entrar');
  await page.locator('[name=password]').fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/jogadores/, { timeout: 15000 });
  await page.goto('/admin/jogos');
  await page.getByRole('button', { name: 'Gerar próxima fase do mata-mata' }).click();
  await expect(page.locator('main [role=alert]')).toContainText('Encerre os jogos de grupo que faltam: jogo 1');
  const decisive = await sql<{ count: number }[]>`SELECT count(*)::int AS count FROM matches WHERE tournament_id = ${tournamentId} AND stage <> 'grupo'`;
  expect(decisive[0].count).toBe(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/jogos');
  for (const name of ['A', 'B', 'C', 'D']) {
    const section = page.locator(`#grupo-${name}`);
    await expect(section.getByRole('heading', { name: `Grupo ${name}` })).toHaveCount(1);
    await expect(section.locator('.match-card')).toHaveCount(3);
    await expect(section.locator('.match-card').first()).not.toContainText(`Grupo ${name}`);
  }
  await expect(page.locator('.match-card')).toHaveCount(12);
  await expect(page.locator('.match-score').first()).toHaveText('––');
  await expect(page.locator('.match-score').first()).toHaveAttribute('aria-label', 'Partida agendada, sem placar');
  for (const heading of ['Quartas de final', 'Semifinal', 'Final']) await expect(page.getByRole('heading', { name: heading, exact: true })).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Ir para um grupo' }).getByRole('link', { name: 'Grupo D' }).click();
  await expect(page.locator('#grupo-D')).toBeInViewport();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: 'docs/fase16/jogos-12-times-390.png', fullPage: true, style: 'nextjs-portal { display: none !important; }' });
});
