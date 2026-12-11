import { test } from "node:test";
import assert from "node:assert/strict";
import { roundRobin } from "./schedule";

for (let n = 3; n <= 8; n++) test(`rodízio com ${n} times`, () => {
  const ids = Array.from({ length: n }, (_, i) => `time-${i}`);
  const schedule = roundRobin(ids);
  assert.equal(schedule.length, n * (n - 1) / 2);
  const pairs = new Set<string>();
  for (const match of schedule) {
    const sameRound = schedule.filter(item => item.round === match.round);
    assert.equal(sameRound.filter(item => [item.homeTeamId, item.awayTeamId].includes(match.homeTeamId)).length, 1);
    assert.equal(sameRound.filter(item => [item.homeTeamId, item.awayTeamId].includes(match.awayTeamId)).length, 1);
    pairs.add([match.homeTeamId, match.awayTeamId].sort().join("|"));
  }
  assert.equal(pairs.size, schedule.length);
  assert.deepEqual(schedule.map(match => match.order), Array.from({ length: schedule.length }, (_, i) => i + 1));
});
