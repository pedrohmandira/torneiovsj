export type ScheduledMatch = { homeTeamId: string; awayTeamId: string; round: number; order: number };

/** Rodízio circular. A vaga vazia dá folga quando há um número ímpar de times. */
export function roundRobin(teamIds: readonly string[]): ScheduledMatch[] {
  if (teamIds.length < 2 || new Set(teamIds).size !== teamIds.length) throw new Error("Escolha pelo menos dois times diferentes.");
  const circle: (string | null)[] = [...teamIds];
  if (circle.length % 2) circle.push(null);
  const result: ScheduledMatch[] = [];
  for (let round = 1; round < circle.length; round++) {
    for (let i = 0; i < circle.length / 2; i++) {
      const a = circle[i], b = circle[circle.length - 1 - i];
      if (a && b) result.push({ homeTeamId: round % 2 ? a : b, awayTeamId: round % 2 ? b : a, round, order: result.length + 1 });
    }
    circle.splice(1, 0, circle.pop()!);
  }
  return result;
}
