import assert from "node:assert/strict";
import test from "node:test";
import { finalDecision } from "./awards";
import type { Match } from "./standings";

const final: Match = { id: "f", homeTeamId: "A", awayTeamId: "B", homeScore: 2, awayScore: 2, status: "encerrada", stage: "final" };
test("final empatada com pênaltis define campeão e vice", () => {
  assert.deepEqual(finalDecision({ ...final, homePenalties: 3, awayPenalties: 4 }), { championId: "B", runnerId: "A", byPenalties: true });
});
test("final empatada sem pênaltis segue parcial", () => {
  assert.equal(finalDecision(final), null);
});
