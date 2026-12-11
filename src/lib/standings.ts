export type Team = { id: string; name: string };
export type Match = { id: string; homeTeamId: string; awayTeamId: string; homeScore: number; awayScore: number; homePenalties?: number | null; awayPenalties?: number | null; status: string; stage?: string };
export type Goal = { matchId: string; teamId: string; playerId: string; isOwnGoal: boolean };
export type Standing = Team & { points: number; played: number; wins: number; draws: number; losses: number; goalsFor: number; goalsAgainst: number; goalDifference: number };

export function scoreFromGoals(match: Match, goals: Goal[]) {
  let home = 0, away = 0;
  for (const goal of goals) {
    if (goal.matchId !== match.id) continue;
    if (goal.teamId === match.homeTeamId) { if (goal.isOwnGoal) away++; else home++; }
    else if (goal.teamId === match.awayTeamId) { if (goal.isOwnGoal) home++; else away++; }
  }
  return { home, away };
}

export function calculateStandings(teams: Team[], matches: Match[], goals: Goal[] = []): Standing[] {
  const rows = new Map(teams.map(team => [team.id, { ...team, points: 0, played: 0, wins: 0, draws: 0, losses: 0, goalsFor: 0, goalsAgainst: 0, goalDifference: 0 }]));
  const finished = matches.filter(match => match.status === "encerrada" && (!match.stage || match.stage === "grupo"));
  for (const match of finished) {
    const home = rows.get(match.homeTeamId), away = rows.get(match.awayTeamId);
    if (!home || !away) continue;
    const matchGoals = goals.filter(goal => goal.matchId === match.id);
    const recorded = scoreFromGoals(match, matchGoals);
    // O placar continua valendo quando o lançamento dos autores está incompleto.
    const useRecorded = matchGoals.length > 0 && matchGoals.length === match.homeScore + match.awayScore;
    const homeScore = useRecorded ? recorded.home : match.homeScore;
    const awayScore = useRecorded ? recorded.away : match.awayScore;
    home.played++; away.played++;
    home.goalsFor += homeScore; home.goalsAgainst += awayScore;
    away.goalsFor += awayScore; away.goalsAgainst += homeScore;
    if (homeScore > awayScore) { home.wins++; away.losses++; home.points += 3; }
    else if (homeScore < awayScore) { away.wins++; home.losses++; away.points += 3; }
    else { home.draws++; away.draws++; home.points++; away.points++; }
  }
  for (const row of rows.values()) row.goalDifference = row.goalsFor - row.goalsAgainst;
  const sorted = [...rows.values()].sort((a, b) => b.points - a.points || b.goalDifference - a.goalDifference || b.goalsFor - a.goalsFor || a.name.localeCompare(b.name, "pt-BR") || a.id.localeCompare(b.id));
  // A mini tabela entre times empatados evita comparações circulares em confronto direto.
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && sorted[end].points === sorted[start].points && sorted[end].goalDifference === sorted[start].goalDifference && sorted[end].goalsFor === sorted[start].goalsFor) end++;
    if (end - start > 1) {
      const ids = new Set(sorted.slice(start, end).map(row => row.id));
      const direct = new Map([...ids].map(id => [id, 0]));
      for (const match of finished) if (ids.has(match.homeTeamId) && ids.has(match.awayTeamId)) {
        const recorded = scoreFromGoals(match, goals);
        const goalCount = goals.filter(goal => goal.matchId === match.id).length;
        const useRecorded = goalCount > 0 && goalCount === match.homeScore + match.awayScore;
        const homeScore = useRecorded ? recorded.home : match.homeScore;
        const awayScore = useRecorded ? recorded.away : match.awayScore;
        if (homeScore > awayScore) direct.set(match.homeTeamId, direct.get(match.homeTeamId)! + 3);
        else if (awayScore > homeScore) direct.set(match.awayTeamId, direct.get(match.awayTeamId)! + 3);
        else { direct.set(match.homeTeamId, direct.get(match.homeTeamId)! + 1); direct.set(match.awayTeamId, direct.get(match.awayTeamId)! + 1); }
      }
      const group = sorted.slice(start, end).sort((a, b) => direct.get(b.id)! - direct.get(a.id)! || a.name.localeCompare(b.name, "pt-BR") || a.id.localeCompare(b.id));
      sorted.splice(start, end - start, ...group);
    }
    start = end;
  }
  return sorted;
}
