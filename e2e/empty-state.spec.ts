import { expect, test } from '@playwright/test';
import postgres from 'postgres';

const tournamentId = '00000000-0000-4000-8000-000000000001';
const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
test.afterAll(async () => { await sql.end(); });

test('todas as páginas públicas mostram o torneio vazio sem aviso de falha', async ({ page }) => {
  await sql`TRUNCATE players, teams CASCADE`;
  await sql`UPDATE tournaments SET status = 'inscricoes' WHERE id = ${tournamentId}`;
  const [counts] = await sql<{ players: number; teams: number; matches: number }[]>`SELECT (SELECT count(*)::int FROM players) AS players, (SELECT count(*)::int FROM teams) AS teams, (SELECT count(*)::int FROM matches) AS matches`;
  expect(counts).toEqual({ players: 0, teams: 0, matches: 0 });

  for (const route of ['/', '/sorteio', '/jogos', '/times', '/artilharia', '/classificacao', '/premiacao']) {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.locator('main [role=alert]')).toHaveCount(0);
    await expect(page.locator('main')).not.toContainText('indisponível');
  }
  await page.goto('/sorteio');
  await expect(page.locator('main')).toContainText('Nenhum sorteio ainda');
  await page.goto('/classificacao');
  await expect(page.locator('main')).toContainText('A classificação dos grupos aparece depois do sorteio dos times.');
  await page.goto('/artilharia');
  await expect(page.locator('main')).toContainText('A artilharia e o ranking de goleiros aparecem depois do sorteio dos times e dos jogos.');
  await page.goto('/premiacao');
  await expect(page.locator('main')).toContainText('Campeão, vice, artilheiro e melhor goleiro serão definidos depois do sorteio dos times e dos jogos.');
});
