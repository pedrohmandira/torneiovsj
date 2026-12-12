import { expect, test } from '@playwright/test';

test('o gol invalida o placar público e a classificação no cache incremental', async ({ page, browser }) => {
  const id = process.env.E2E_GAME_ID!;
  const publicView = await browser.newContext();
  const visitor = await publicView.newPage();
  try {
    await visitor.goto(`/jogos/${id}`);
    await expect(visitor.locator('.match-score')).toHaveAttribute('aria-label', 'Placar 0 a 0');
    await visitor.goto('/classificacao');
    await expect(visitor.locator('.standings-table tbody tr').first()).toContainText('Time Alfa');
    await expect(visitor.locator('.standings-table tbody tr').first().locator('td').nth(7)).toHaveText('0');

    await page.goto('/admin/entrar');
    await page.locator('[name=password]').fill(process.env.ADMIN_PASSWORD!);
    await page.getByRole('button', { name: 'Entrar', exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/jogadores/);
    await page.goto(`/admin/jogos/${id}`);
    await page.getByRole('button', { name: 'Gol para o Time Zeta' }).click();
    await page.locator('.goal-picker').getByRole('button', { name: 'Jogador Zeta' }).click();
    await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', 'Placar 1 a 0');

    await visitor.goto(`/jogos/${id}`);
    await expect(visitor.locator('.match-score')).toHaveAttribute('aria-label', 'Placar 1 a 0');

    await page.locator('details').filter({ hasText: 'Encerrar partida' }).locator('summary').click();
    await page.locator('[name=confirm]').check();
    await page.getByRole('button', { name: 'Encerrar partida' }).click();
    await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', 'Placar 1 a 0');
    await expect(page.locator('.match-meta').first()).toContainText('Encerrada');
    await visitor.goto('/classificacao');
    const zeta = visitor.locator('.standings-table tbody tr').filter({ hasText: 'Time Zeta' });
    await expect(zeta.locator('td').nth(7)).toHaveText('1');
  } finally {
    await publicView.close();
  }
});
