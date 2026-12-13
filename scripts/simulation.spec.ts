import { expect, test, type Page } from '@playwright/test';

const names = Array.from({ length: 20 }, (_, i) => `Simulacao Jogador ${String(i + 1).padStart(2, '0')}`);
const teamNames = ['Time Azul', 'Time Vermelho', 'Time Amarelo', 'Time Branco'];
type Game = { href: string; home: string; away: string; homeGoals: number; awayGoals: number };

async function score(page: Page, team: string, scorer: string, own = false, minute?: number) {
  await page.getByRole('button', { name: `Gol para o ${team}` }).click();
  if (own) await page.locator('.goal-picker [name=ownGoal]').check();
  if (minute !== undefined) await page.locator('.goal-picker [name=minute]').fill(String(minute));
  await page.locator('.goal-picker').getByRole('button', { name: scorer, exact: true }).click();
  await expect(page.locator('.goal-list li').last()).toContainText(scorer);
}

async function play(page: Page, game: Game, roster: Record<string, { keeper: string; scorer: string }>, options: { own?: boolean; undo?: boolean; final?: boolean } = {}) {
  await page.goto(game.href);
  await page.getByRole('button', { name: 'Iniciar partida' }).click();
  await expect(page).toHaveURL(/ok=Partida/);
  for (let i = 0; i < 2; i++) {
    const form = page.locator('.keeper-form').nth(i);
    const team = i ? game.away : game.home;
    await form.locator('select').selectOption({ label: `${roster[team].keeper} · goleiro cadastrado` });
    await form.getByRole('button', { name: 'Salvar goleiro' }).click();
  }
  if (options.own) await score(page, game.home, roster[game.away].scorer, true);
  await score(page, game.home, roster[game.home].scorer, false, 12);
  if (options.undo) {
    await page.getByRole('button', { name: 'Desfazer último gol' }).click();
    await expect(page.locator('.goal-list li')).toHaveCount(options.own ? 1 : 0);
    await score(page, game.home, roster[game.home].scorer, false, 17);
  }
  if (options.final) await score(page, game.away, roster[game.away].scorer);
  await page.locator('details').filter({ hasText: 'Encerrar partida' }).locator('summary').click();
  const end = page.locator('details').filter({ hasText: 'Encerrar partida' });
  if (options.final) {
    await end.locator('[name=homePenalties]').fill('4');
    await end.locator('[name=awayPenalties]').fill('3');
  }
  await end.locator('[name=confirm]').check();
  await end.getByRole('button', { name: 'Encerrar partida' }).click();
  await expect(page).toHaveURL(/ok=Partida/);
  await expect(page.locator('.scoreboard-score')).toHaveAttribute('aria-label', `Placar ${game.homeGoals} a ${game.awayGoals}`);
}

test('simulação completa pela interface contra branch Neon', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/admin/entrar');
  await page.locator('[name=password]').fill(process.env.ADMIN_PASSWORD!);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/jogadores/);
  const addForm = page.locator('form').filter({ has: page.getByRole('button', { name: 'Adicionar à lista' }) });
  for (let i = 0; i < names.length; i++) {
    await addForm.locator('[name=name]').fill(names[i]);
    await addForm.locator('[name=eligibility][value=morador]').check();
    await addForm.locator(`[name=isGoalkeeper][value=${i < 4 ? 'sim' : 'nao'}]`).check();
    await page.getByRole('button', { name: 'Adicionar à lista' }).click();
    await expect(page.getByRole('status')).toContainText('Jogador adicionado');
    await expect(page.locator('.admin-player').last()).toContainText(names[i]);
  }
  await expect(page.locator('.admin-player')).toHaveCount(20);
  await page.goto('/admin/sorteio');
  await expect(page.locator('main')).toContainText('20 inscritos');
  await page.locator('[name=count]').fill('4');
  await page.getByRole('button', { name: 'Ver prévia' }).click();
  await expect(page.locator('.team-card')).toHaveCount(4);
  await page.getByRole('button', { name: 'Confirmar sorteio' }).click();
  await expect(page).toHaveURL(/\/admin\/sorteio\?ok=/);
  await page.goto('/times');
  const roster: Record<string, { keeper: string; scorer: string }> = {};
  for (const card of await page.locator('.team-card').all()) {
    const team = (await card.locator('h2').innerText()).trim();
    const members = await card.locator('li').all();
    expect(members).toHaveLength(5);
    let keeperName = '', scorerName = '';
    for (const member of members) {
      const text = (await member.innerText()).replace('Goleiro', '').trim();
      if (await member.locator('.tag').count()) keeperName = text;
      else if (!scorerName) scorerName = text;
    }
    expect(keeperName).toBeTruthy();
    expect(scorerName).toBeTruthy();
    roster[team] = { keeper: keeperName, scorer: scorerName };
  }
  expect(Object.keys(roster).sort()).toEqual([...teamNames].sort());
  console.log('Sorteio: esperado 20 inscritos, 4 goleiros em 4 times de 5; tela confirmou.');
  await page.goto('/admin/jogos');
  await page.getByRole('button', { name: 'Gerar tabela de jogos' }).click();
  await expect(page).toHaveURL(/\/admin\/jogos\?ok=/);
  await expect(page.locator('.match-card')).toHaveCount(6);
  const games: Game[] = [];
  for (const card of await page.locator('.match-card').all()) {
    const labels = await card.locator('.match-team').allInnerTexts();
    games.push({ href: (await card.getAttribute('href'))!, home: labels[0].trim(), away: labels[1].trim(), homeGoals: 1, awayGoals: 0 });
  }
  games[0].homeGoals = 2;
  for (let i = 0; i < games.length; i++) await play(page, games[i], roster, { own: i === 0, undo: i === 0 });
  await page.goto('/classificacao');
  const actual = await page.locator('.standings-table tbody tr').evaluateAll(rows => rows.map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent?.trim() ?? '')));
  const expected = Object.fromEntries(teamNames.map(name => [name, { pts: 0, gf: 0, ga: 0 }]));
  for (const game of games) {
    expected[game.home].pts += 3;
    expected[game.home].gf += game.homeGoals;
    expected[game.home].ga += game.awayGoals;
    expected[game.away].gf += game.awayGoals;
    expected[game.away].ga += game.homeGoals;
  }
  for (const row of actual) {
    const x = expected[row[0]];
    expect([Number(row[1]), Number(row[7]), Number(row[8])]).toEqual([x.pts, x.gf, x.ga]);
  }
  console.log('Grupos: esperado pontos/GP/GC', JSON.stringify(expected), 'tela', JSON.stringify(actual));
  await page.goto('/artilharia');
  await expect(page.locator('main')).toContainText('Artilharia');
  await expect(page.locator('.ranking-list').first().locator('li')).toHaveCount(3);
  const top = actual[0][0], second = actual[1][0];
  const semiGames: Game[] = [];
  for (const pair of [[top, actual[3][0]], [second, actual[2][0]]]) {
    await page.goto('/admin/jogos');
    await page.locator('[name=stage]').selectOption('semifinal');
    await page.locator('[name=homeTeamId]').selectOption({ label: pair[0] });
    await page.locator('[name=awayTeamId]').selectOption({ label: pair[1] });
    await page.getByRole('button', { name: 'Adicionar partida' }).click();
    await expect(page).toHaveURL(/\/admin\/jogos\?ok=/);
    const card = page.locator('.match-card').last();
    const semi = { href: (await card.getAttribute('href'))!, home: pair[0], away: pair[1], homeGoals: 1, awayGoals: 0 };
    semiGames.push(semi);
    await play(page, semi, roster);
  }
  await page.goto('/admin/jogos');
  await page.locator('[name=stage]').selectOption('final');
  await page.locator('[name=homeTeamId]').selectOption({ label: top });
  await page.locator('[name=awayTeamId]').selectOption({ label: second });
  await page.getByRole('button', { name: 'Adicionar partida' }).click();
  await expect(page).toHaveURL(/\/admin\/jogos\?ok=/);
  const finalCard = page.locator('.match-card').last();
  const finalGame = { href: (await finalCard.getAttribute('href'))!, home: top, away: second, homeGoals: 1, awayGoals: 1 };
  await play(page, finalGame, roster, { final: true });
  const allGames = [...games, ...semiGames, finalGame];
  const counts = Object.fromEntries(teamNames.map(name => [name, 0]));
  const keeperStats = Object.fromEntries(teamNames.map(name => [name, { played: 0, conceded: 0, clean: 0 }]));
  for (const game of allGames) {
    counts[game.home]++;
    if (game === finalGame) counts[game.away]++;
    for (const [team, conceded] of [[game.home, game.awayGoals], [game.away, game.homeGoals]] as const) {
      keeperStats[team].played++;
      keeperStats[team].conceded += conceded;
      if (conceded === 0) keeperStats[team].clean++;
    }
  }
  await page.goto('/premiacao');
  await expect(page.locator('main')).toContainText('Final decidida nos pênaltis');
  await expect(page.locator('.award-grid .card').nth(0)).toContainText(top);
  await expect(page.locator('.award-grid .card').nth(1)).toContainText(second);
  const maxGoals = Math.max(...Object.values(counts));
  for (const team of teamNames.filter(name => counts[name] === maxGoals)) await expect(page.locator('.award-grid .card').nth(2)).toContainText(roster[team].scorer);
  await expect(page.locator('.award-grid .card').nth(2)).toContainText(`${maxGoals} gols`);
  await page.goto('/artilharia');
  for (const team of teamNames.filter(name => counts[name] > 0)) {
    const row = page.locator('.ranking-list').first().locator('li').filter({ hasText: roster[team].scorer });
    await expect(row).toContainText(`${counts[team]} ${counts[team] === 1 ? 'gol' : 'gols'}`);
  }
  for (const team of teamNames) {
    const row = page.locator('.ranking-list').nth(1).locator('li').filter({ hasText: roster[team].keeper });
    const stat = keeperStats[team];
    await expect(row).toContainText(`${stat.played} jogos`);
    await expect(row).toContainText(`${stat.clean} sem sofrer gol`);
    await expect(row).toContainText((stat.conceded / stat.played).toLocaleString('pt-BR', { maximumFractionDigits: 2 }));
  }
  console.log('Artilharia esperada', JSON.stringify(counts), 'goleiros esperados', JSON.stringify(keeperStats), 'tela confirmou.');
  console.log(`Final: esperado ${top} campeão após 1-1 e 4-3 nos pênaltis, ${second} vice; tela confirmou.`);
});
