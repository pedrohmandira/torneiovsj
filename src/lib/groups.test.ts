import assert from "node:assert/strict";
import test from "node:test";
import { drawTeams, groupOptions } from "./draw";
import { groupSchedule, groupStandings, nextKnockoutRound, type GroupMatch, type GroupTeam } from "./groups";

for (let count = 3; count <= 12; count++) test(`divisões para ${count} times`, () => {
  const players = Array.from({ length: count * 2 }, (_, i) => ({ id: String(i).padStart(2, "0"), name: `Pessoa ${i}`, isGoalkeeper: i < count }));
  const options = groupOptions(count);
  assert.ok(options.length > 0);
  assert.deepEqual(options.map(option => option.count), count === 12 ? [1, 2, 4] : count >= 6 ? [1, 2] : [1]);
  for (const option of options) {
    const a = drawTeams(players, count, "semente-teste", option.count);
    const b = drawTeams([...players].reverse(), count, "semente-teste", option.count);
    assert.deepEqual(a, b, "mesma semente reproduz escalação e grupos");
    assert.deepEqual([...Array(option.count)].map((_, i) => a.filter(team => team.group === String.fromCharCode(65 + i)).length), option.sizes);
    assert.ok(a.every(team => team.players.filter(player => player.isGoalkeeper).length === 1));
  }
});

test("grupos desiguais usam tabelas separadas e jogos apenas internos", () => {
  const teams: GroupTeam[] = ["A", "B", "C", "D", "E", "F", "G"].map((id, i) => ({ id, name: id, group: i < 4 ? "A" : "B" }));
  const schedule = groupSchedule(teams);
  assert.equal(schedule.length, 9);
  assert.equal(schedule.filter(game => game.group === "A").length, 6);
  assert.equal(schedule.filter(game => game.group === "B").length, 3);
  assert.ok(schedule.every(game => teams.find(team => team.id === game.homeTeamId)?.group === teams.find(team => team.id === game.awayTeamId)?.group));
  const games: GroupMatch[] = schedule.map(game => ({ ...game, id: String(game.order), status: "encerrada", homeScore: 0, awayScore: 0 }));
  const standings = groupStandings(teams, games);
  assert.deepEqual(standings.map(group => group.rows.map(row => row.points)), [[3, 3, 3, 3], [2, 2, 2]]);
  assert.deepEqual(standings.map(group => group.rows.map(row => row.played)), [[3, 3, 3, 3], [2, 2, 2]]);
});

test("um grupo vai direto à final e cinco times não podem formar dois grupos", () => {
  const teams: GroupTeam[] = ["A", "B", "C"].map(id => ({ id, name: id, group: "A" }));
  const games: GroupMatch[] = groupSchedule(teams).map(game => ({ ...game, id: String(game.order), status: "encerrada", homeScore: 0, awayScore: 0 }));
  assert.deepEqual(nextKnockoutRound(teams, games), [{ homeTeamId: "A", awayTeamId: "B", stage: "final" }]);
  assert.deepEqual(groupOptions(5).map(option => option.count), [1]);
  const roster = Array.from({ length: 5 }, (_, i) => ({ id: String(i), name: String(i), isGoalkeeper: true }));
  assert.throws(() => drawTeams(roster, 5, "seed", 2), /menos de 3 times/);
});

test("dois grupos cruzam primeiros com segundos e final recebe vencedores dos pênaltis", () => {
  const teams: GroupTeam[] = ["A1", "A2", "A3", "B1", "B2", "B3"].map((id, i) => ({ id, name: id, group: i < 3 ? "A" : "B" }));
  const groups: GroupMatch[] = groupSchedule(teams).map(game => ({ ...game, id: String(game.order), status: "encerrada", homeScore: 0, awayScore: 0 }));
  const semi = nextKnockoutRound(teams, groups);
  assert.deepEqual(semi, [{ homeTeamId: "A1", awayTeamId: "B2", stage: "semifinal" }, { homeTeamId: "B1", awayTeamId: "A2", stage: "semifinal" }]);
  const semiGames: GroupMatch[] = semi.map((game, i) => ({ ...game, id: `s${i}`, status: "encerrada", homeScore: 1, awayScore: 1, homePenalties: i ? 2 : 4, awayPenalties: i ? 3 : 3 }));
  assert.deepEqual(nextKnockoutRound(teams, [...groups, ...semiGames]), [{ homeTeamId: "A1", awayTeamId: "A2", stage: "final" }]);
  assert.throws(() => nextKnockoutRound(teams, [{ ...groups[0], status: "agendada" }, ...groups.slice(1)]), /jogo 1.*grupo A/);
});

test("quatro grupos geram quartas sem reencontro interno e depois semifinais", () => {
  const teams: GroupTeam[] = ["A", "B", "C", "D"].flatMap(group => [1, 2, 3].map(rank => ({ id: `${group}${rank}`, name: `${group}${rank}`, group })));
  const groups: GroupMatch[] = groupSchedule(teams).map(game => ({ ...game, id: String(game.order), status: "encerrada", homeScore: 0, awayScore: 0 }));
  const quarters = nextKnockoutRound(teams, groups);
  assert.deepEqual(quarters.map(game => [game.homeTeamId, game.awayTeamId]), [["A1", "B2"], ["C1", "D2"], ["B1", "A2"], ["D1", "C2"]]);
  const quarterGames: GroupMatch[] = quarters.map((game, i) => ({ ...game, id: `q${i}`, status: "encerrada", homeScore: 1, awayScore: 0 }));
  assert.deepEqual(nextKnockoutRound(teams, [...groups, ...quarterGames]), [{ homeTeamId: "A1", awayTeamId: "C1", stage: "semifinal" }, { homeTeamId: "B1", awayTeamId: "D1", stage: "semifinal" }]);
});
