import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { goals, matches, matchGoalkeepers, players, teams, teamPlayers } from "@/db/schema";
import { TOURNAMENT_ID } from "@/lib/tournament";
import { tournaments } from "@/db/schema";

export async function loadResults() {
  const db = getDb();
  const [[tournament], teamRows, matchRows, playerRows] = await Promise.all([
    db.select({ id: tournaments.id, status: tournaments.status }).from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).limit(1),
    db.select({ id: teams.id, name: teams.name, group: teams.group, color: teams.color }).from(teams).where(eq(teams.tournamentId, TOURNAMENT_ID)),
    db.select({ id: matches.id, homeTeamId: matches.homeTeamId, awayTeamId: matches.awayTeamId, homeScore: matches.homeScore, awayScore: matches.awayScore, homePenalties: matches.homePenalties, awayPenalties: matches.awayPenalties, status: matches.status, stage: matches.stage, group: matches.group }).from(matches).where(eq(matches.tournamentId, TOURNAMENT_ID)),
    db.select({ id: players.id, name: players.name }).from(players).where(eq(players.tournamentId, TOURNAMENT_ID)),
  ]);
  if (!tournament) throw new Error("Torneio não encontrado. Aplique as migrations.");
  const ids = matchRows.map(match => match.id);
  const [goalRows, goalkeeperRows, memberships] = await Promise.all([
    ids.length ? db.select({ matchId: goals.matchId, teamId: goals.teamId, playerId: goals.playerId, isOwnGoal: goals.isOwnGoal }).from(goals).where(inArray(goals.matchId, ids)) : Promise.resolve([]),
    ids.length ? db.select({ matchId: matchGoalkeepers.matchId, teamId: matchGoalkeepers.teamId, playerId: matchGoalkeepers.playerId }).from(matchGoalkeepers).where(inArray(matchGoalkeepers.matchId, ids)) : Promise.resolve([]),
    teamRows.length ? db.select({ teamId: teamPlayers.teamId, playerId: teamPlayers.playerId }).from(teamPlayers).where(inArray(teamPlayers.teamId, teamRows.map(team => team.id))) : Promise.resolve([]),
  ]);
  return { tournament, teams: teamRows, matches: matchRows, players: playerRows, goals: goalRows, goalkeepers: goalkeeperRows, memberships };
}
