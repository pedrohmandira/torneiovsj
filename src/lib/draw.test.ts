import assert from "node:assert/strict";
import test from "node:test";
import { drawTeams } from "./draw";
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
