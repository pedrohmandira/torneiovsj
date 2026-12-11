import { eq, inArray } from "drizzle-orm";
import { getDb } from "@/db";
import { goals, matches, matchGoalkeepers, players, teams, teamPlayers } from "@/db/schema";
import { getTournament } from "@/lib/tournament";

export async function loadResults() {
  const tournament = await getTournament();
  const db = getDb();
  const [teamRows, matchRows, playerRows] = await Promise.all([
    db.select({ id: teams.id, name: teams.name }).from(teams).where(eq(teams.tournamentId, tournament.id)),
    db.select().from(matches).where(eq(matches.tournamentId, tournament.id)),
    db.select({ id: players.id, name: players.name }).from(players).where(eq(players.tournamentId, tournament.id)),
  ]);
  const ids = matchRows.map(match => match.id);
  const [goalRows, goalkeeperRows, memberships] = await Promise.all([
    ids.length ? db.select().from(goals).where(inArray(goals.matchId, ids)) : Promise.resolve([]),
    ids.length ? db.select().from(matchGoalkeepers).where(inArray(matchGoalkeepers.matchId, ids)) : Promise.resolve([]),
    teamRows.length ? db.select().from(teamPlayers).where(inArray(teamPlayers.teamId, teamRows.map(team => team.id))) : Promise.resolve([]),
  ]);
  return { tournament, teams: teamRows, matches: matchRows, players: playerRows, goals: goalRows, goalkeepers: goalkeeperRows, memberships };
}
