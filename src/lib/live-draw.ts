import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { draws, players, teamPlayers, teams } from "@/db/schema";
import { DrawPlayer, drawTeamsWithTrace } from "@/lib/draw";
import { getTournament } from "@/lib/tournament";

export type LiveTeam = { id: string; name: string; color: string; group: string; players: DrawPlayer[] };
export type LiveDraw = { number: number; seed: string; createdAt: string; groupCount: number; teams: LiveTeam[]; assignments: { player: DrawPlayer; teamIndex: number }[]; groupOrder: number[]; replaySource: "algorithm" | "saved" };
export async function getLiveDraw(): Promise<LiveDraw | null> {
  const tournament = await getTournament();
  const db = getDb();
  const history = await db.select().from(draws).where(eq(draws.tournamentId, tournament.id)).orderBy(asc(draws.createdAt), asc(draws.id));
  const latest = history.at(-1);
  if (!latest) return null;
  const teamRows = await db.select().from(teams).where(eq(teams.tournamentId, tournament.id)).orderBy(asc(teams.createdAt), asc(teams.id));
  const memberRows = await db.select({ teamId: teamPlayers.teamId, id: players.id, name: players.name, isGoalkeeper: players.isGoalkeeper }).from(teamPlayers).innerJoin(players, eq(players.id, teamPlayers.playerId)).innerJoin(teams, eq(teams.id, teamPlayers.teamId)).where(eq(teams.tournamentId, tournament.id)).orderBy(asc(players.name), asc(players.id));
  const saved: LiveTeam[] = teamRows.map(team => ({ id: team.id, name: team.name, color: team.color, group: team.group ?? "A", players: memberRows.filter(p => p.teamId === team.id).map(p => ({ id: p.id, name: p.name, isGoalkeeper: p.isGoalkeeper })) })).sort((a, b) => a.group.localeCompare(b.group) || a.name.localeCompare(b.name, "pt-BR"));
  const roster = await db.select({ id: players.id, name: players.name, isGoalkeeper: players.isGoalkeeper }).from(players).where(eq(players.tournamentId, tournament.id));
  try {
    const trace = drawTeamsWithTrace(roster, saved.length, latest.seed, latest.groupCount);
    const savedIndex = trace.teams.map(team => saved.findIndex(candidate => candidate.group === team.group && candidate.players.length === team.players.length && team.players.every(player => candidate.players.some(member => member.id === player.id))));
    const matches = savedIndex.every(index => index >= 0) && new Set(savedIndex).size === saved.length;
    if (matches) return { number: history.length, seed: latest.seed, createdAt: latest.createdAt.toISOString(), groupCount: latest.groupCount, teams: saved, assignments: trace.assignments.map(a => ({ player: saved[savedIndex[a.teamIndex]].players.find(p => p.id === a.player.id)!, teamIndex: savedIndex[a.teamIndex] })), groupOrder: trace.groupOrder.map(index => savedIndex[index]), replaySource: "algorithm" };

  } catch { /* Historical roster or teams changed. */ }
  // Times gravados são a fonte da verdade se o elenco mudou. A ordem de fallback é estável por nome e ID.
  const assignments = saved.flatMap((team, teamIndex) => team.players.map(player => ({ player, teamIndex }))).sort((a, b) => a.player.name.localeCompare(b.player.name, "pt-BR") || a.player.id.localeCompare(b.player.id));
  const groupOrder = saved.map((_, index) => index).sort((a, b) => saved[a].group.localeCompare(saved[b].group) || a - b);
  return { number: history.length, seed: latest.seed, createdAt: latest.createdAt.toISOString(), groupCount: latest.groupCount, teams: saved, assignments, groupOrder, replaySource: "saved" };
}
