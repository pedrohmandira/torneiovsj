import type { Goal, Match, Team } from "./standings";

export type Player = { id: string; name: string };
export type GoalkeeperEntry = { matchId: string; teamId: string; playerId: string };
export type Scorer = Player & { teamName: string; goals: number };
export type Goalkeeper = Player & { teamName: string; played: number; conceded: number; average: number; cleanSheets: number };
export const MIN_GOALKEEPER_GAMES = 2;

export function calculateScorers(players: Player[], teams: Team[], memberships: { teamId: string; playerId: string }[], goals: Goal[], matches: Match[]): Scorer[] {
  const finished = new Set(matches.filter(match => match.status === "encerrada").map(match => match.id));
  const playerById = new Map(players.map(player => [player.id, player]));
  const teamById = new Map(teams.map(team => [team.id, team.name]));
  const memberTeam = new Map(memberships.map(member => [member.playerId, member.teamId]));
  const counts = new Map<string, number>();
  for (const goal of goals) if (!goal.isOwnGoal && finished.has(goal.matchId) && playerById.has(goal.playerId)) counts.set(goal.playerId, (counts.get(goal.playerId) ?? 0) + 1);
  return [...counts].map(([id, count]) => ({ ...playerById.get(id)!, teamName: teamById.get(memberTeam.get(id) ?? "") ?? "Time não informado", goals: count }))
    .sort((a, b) => b.goals - a.goals || a.name.localeCompare(b.name, "pt-BR") || a.id.localeCompare(b.id));
}

export function calculateGoalkeepers(players: Player[], teams: Team[], matches: Match[], entries: GoalkeeperEntry[], minimum = MIN_GOALKEEPER_GAMES) {
  const finished = matches.filter(match => match.status === "encerrada");
  const entryByMatchTeam = new Map(entries.map(entry => [`${entry.matchId}:${entry.teamId}`, entry]));
  const complete = finished.every(match => entryByMatchTeam.has(`${match.id}:${match.homeTeamId}`) && entryByMatchTeam.has(`${match.id}:${match.awayTeamId}`));
  const playerById = new Map(players.map(player => [player.id, player]));
  const teamById = new Map(teams.map(team => [team.id, team.name]));
  const rows = new Map<string, Goalkeeper>();
  if (!complete) return { complete, ranked: [] as Goalkeeper[], all: [] as Goalkeeper[] };
  for (const match of finished) for (const [teamId, conceded] of [[match.homeTeamId, match.awayScore], [match.awayTeamId, match.homeScore]] as const) {
    const entry = entryByMatchTeam.get(`${match.id}:${teamId}`)!;
    const player = playerById.get(entry.playerId);
    if (!player) continue;
    const row = rows.get(player.id) ?? { ...player, teamName: teamById.get(teamId) ?? "Time não informado", played: 0, conceded: 0, average: 0, cleanSheets: 0 };
    row.played++; row.conceded += conceded; if (conceded === 0) row.cleanSheets++;
    row.average = row.conceded / row.played;
    rows.set(player.id, row);
  }
  const all = [...rows.values()];
  const ranked = all.filter(row => row.played >= minimum).sort((a, b) => a.average - b.average || b.cleanSheets - a.cleanSheets || b.played - a.played || a.name.localeCompare(b.name, "pt-BR") || a.id.localeCompare(b.id));
  return { complete, ranked, all };
}

export function goalkeeperLeaders(ranked: Goalkeeper[]) {
  const first = ranked[0];
  return first ? ranked.filter(row => row.conceded * first.played === first.conceded * row.played && row.cleanSheets === first.cleanSheets && row.played === first.played) : [];
}
