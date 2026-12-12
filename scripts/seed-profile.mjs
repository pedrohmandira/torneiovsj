// Disposable Neon branch only: reproducible CPU fixture, never production.
import { randomUUID } from 'node:crypto';
import postgres from 'postgres';

if (!/^e2e-[a-f0-9]{16}$/.test(process.argv[2])) throw new Error('Expected disposable E2E branch');
const { execFileSync } = await import('node:child_process');
const url = execFileSync('neon', ['connection-string', process.argv[2], '--project-id', 'autumn-pond-21681417', '--pooled'], { encoding: 'utf8' }).trim();
const db = postgres(url, { max: 1 });
const tournament = '00000000-0000-4000-8000-000000000001';
try {
  await db`TRUNCATE players, teams CASCADE`;
  const teamIds = Array.from({ length: 4 }, () => randomUUID());
  const players = Array.from({ length: 4 }, () => Array.from({ length: 5 }, () => randomUUID()));
  for (let t = 0; t < 4; t++) {
    await db`INSERT INTO teams (id, tournament_id, name, color) VALUES (${teamIds[t]}, ${tournament}, ${`Time ${t + 1}`}, '#123456')`;
    for (let p = 0; p < 5; p++) {
      await db`INSERT INTO players (id, tournament_id, name, eligibility, is_goalkeeper) VALUES (${players[t][p]}, ${tournament}, ${`Jogador ${t + 1}-${p + 1}`}, 'morador', ${p === 0})`;
      await db`INSERT INTO team_players (team_id, player_id) VALUES (${teamIds[t]}, ${players[t][p]})`;
    }
  }
  const pairs = [[0, 1], [2, 3], [0, 2], [1, 3], [0, 3], [1, 2], [0, 1], [2, 3], [0, 2]];
  for (let m = 0; m < pairs.length; m++) {
    const [home, away] = pairs[m];
    const id = randomUUID();
    const count = m < 3 ? 3 : 2;
    const homeScore = Math.ceil(count / 2), awayScore = Math.floor(count / 2);
    await db`INSERT INTO matches (id, tournament_id, stage, round, home_team_id, away_team_id, status, home_score, away_score, "order") VALUES (${id}, ${tournament}, 'grupo', ${Math.floor(m / 3) + 1}, ${teamIds[home]}, ${teamIds[away]}, 'encerrada', ${homeScore}, ${awayScore}, ${m + 1})`;
    for (let g = 0; g < count; g++) {
      const team = g % 2 === 0 ? home : away;
      await db`INSERT INTO goals (match_id, player_id, team_id, minute) VALUES (${id}, ${players[team][(g % 4) + 1]}, ${teamIds[team]}, ${g * 10 + 1})`;
    }
  }
  await db`UPDATE tournaments SET status = 'em_andamento' WHERE id = ${tournament}`;
  console.log('Seeded 20 players, 9 finished matches, 21 goals');
} finally {
  await db.end();
}
