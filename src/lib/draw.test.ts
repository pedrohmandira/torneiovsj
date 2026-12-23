import assert from "node:assert/strict";
import test from "node:test";
import { drawTeams, drawTeamsWithTrace } from "./draw";
const players = Array.from({ length: 23 }, (_, i) => ({ id: String(i).padStart(2, "0"), name: `Pessoa ${i}`, isGoalkeeper: i < 4 }));
test("mesmo seed reproduz o mesmo sorteio, independentemente da ordem de entrada", () => {
  assert.deepEqual(drawTeams(players, 4, "semente-exemplo"), drawTeams([...players].reverse(), 4, "semente-exemplo"));
});
test("goleiros ficam em times distintos quando há um por time", () => {
  const result = drawTeams(players, 4, "outra-semente");
  assert.deepEqual(result.map(t => t.players.filter(p => p.isGoalkeeper).length), [1, 1, 1, 1]);
});
test("times diferem no máximo por uma pessoa e ninguém some", () => {
  const result = drawTeams(players, 4, "equilibrio");
  const sizes = result.map(t => t.players.length);
  assert.ok(Math.max(...sizes) - Math.min(...sizes) <= 1);
  assert.deepEqual(result.flatMap(t => t.players.map(p => p.id)).sort(), players.map(p => p.id).sort());
});

test("a sequência reconstrói exatamente times e grupos sem alterar o sorteio", () => {
  const trace = drawTeamsWithTrace(players, 6, "ordem-publica", 2);
  const rebuilt = trace.teams.map(team => ({ ...team, players: [] as typeof players }));
  for (const assignment of trace.assignments) rebuilt[assignment.teamIndex].players.push(assignment.player);
  for (let i = 0; i < trace.groupOrder.length; i++) rebuilt[trace.groupOrder[i]].group = String.fromCharCode(65 + i % 2);
  assert.deepEqual(rebuilt, trace.teams);
  assert.deepEqual(trace.teams, drawTeams(players, 6, "ordem-publica", 2));
});
test("33 jogadores sem goleiro em 8 times e 2 grupos mantêm a ordem publicada", () => {
  const roster = Array.from({ length: 33 }, (_, i) => ({ id: `id-${i.toString().padStart(2, "0")}`, name: `Jogador ${i + 1}`, isGoalkeeper: false }));
  const trace = drawTeamsWithTrace(roster, 8, "cenario-real", 2);
  assert.equal(trace.assignments.length, 33);
  assert.equal(new Set(trace.assignments.map(a => a.player.id)).size, 33);
  const rebuilt = trace.teams.map(() => [] as string[]);
  for (const { player, teamIndex } of trace.assignments) rebuilt[teamIndex].push(player.id);
  assert.deepEqual(rebuilt, trace.teams.map(team => team.players.map(player => player.id)));
  assert.deepEqual(trace.teams.map(team => team.group).sort(), ["A", "A", "A", "A", "B", "B", "B", "B"]);
});

test("12 times recebem nomes sequenciais e cores únicas", () => {
  const roster = Array.from({ length: 36 }, (_, i) => ({ id: `p-${i}`, name: `Jogador ${i}`, isGoalkeeper: false }));
  const result = drawTeams(roster, 12, "cores-distintas", 4);
  assert.deepEqual(result.map(team => team.name), Array.from({ length: 12 }, (_, i) => `Time ${i + 1}`));
  assert.equal(new Set(result.map(team => team.color)).size, 12);
});
