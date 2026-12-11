import type { Match } from "./standings";

export function finalDecision(final?: Match) {
  if (!final || final.status !== "encerrada") return null;
  const homeWins = final.homeScore > final.awayScore ||
    (final.homeScore === final.awayScore && final.homePenalties != null && final.awayPenalties != null && final.homePenalties > final.awayPenalties);
  const awayWins = final.awayScore > final.homeScore ||
    (final.homeScore === final.awayScore && final.homePenalties != null && final.awayPenalties != null && final.awayPenalties > final.homePenalties);
  if (!homeWins && !awayWins) return null;
  return { championId: homeWins ? final.homeTeamId : final.awayTeamId, runnerId: homeWins ? final.awayTeamId : final.homeTeamId, byPenalties: final.homeScore === final.awayScore };
}
