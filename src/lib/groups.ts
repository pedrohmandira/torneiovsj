import { calculateStandings, type Goal, type Match } from "./standings";
import { roundRobin } from "./schedule";

export type GroupTeam = { id: string; name: string; group: string | null };
export type GroupMatch = Match & { group?: string | null; stage?: string; order?: number; round?: number | null };
export type KnockoutPair = { homeTeamId: string; awayTeamId: string; stage: "quartas" | "semifinal" | "final" };

export function groupStandings(teams: GroupTeam[], matches: GroupMatch[], goals: Goal[] = []) {
  const names = [...new Set(teams.map(team => team.group ?? "A"))].sort();
  return names.map(name => ({ name, rows: calculateStandings(teams.filter(team => (team.group ?? "A") === name), matches.filter(match => match.stage === "grupo" && (match.group ?? "A") === name), goals) }));
}

export function groupSchedule(teams: GroupTeam[]) {
  let order = 0;
  return groupStandings(teams, []).flatMap(({ name, rows }) => roundRobin(rows.map(row => row.id)).map(match => ({ ...match, group: name, order: ++order, stage: "grupo" as const })));
}

function winner(match: GroupMatch) {
  if (match.status !== "encerrada") throw new Error(`Jogo ${match.id} ainda não terminou.`);
  if (match.homeScore > match.awayScore || (match.homeScore === match.awayScore && (match.homePenalties ?? -1) > (match.awayPenalties ?? -1))) return match.homeTeamId;
  if (match.awayScore > match.homeScore || (match.homeScore === match.awayScore && (match.awayPenalties ?? -1) > (match.homePenalties ?? -1))) return match.awayTeamId;
  throw new Error(`Jogo ${match.id} precisa de pênaltis para definir o vencedor.`);
}

export function nextKnockoutRound(teams: GroupTeam[], matches: GroupMatch[], goals: Goal[] = []): KnockoutPair[] {
  const groups = groupStandings(teams, matches, goals);
  if (![1, 2, 4].includes(groups.length) || groups.some(group => group.rows.length < 3)) throw new Error("A divisão dos grupos não permite dois classificados por grupo e um mata-mata sem folgas.");
  const groupGames = matches.filter(match => match.stage === "grupo");
  const missing = groupGames.filter(match => match.status !== "encerrada");
  if (missing.length) throw new Error(`Encerre os jogos de grupo que faltam: ${missing.map(match => `jogo ${match.order ?? match.id} (grupo ${match.group ?? "A"}: ${teams.find(team => team.id === match.homeTeamId)?.name ?? "time"} x ${teams.find(team => team.id === match.awayTeamId)?.name ?? "time"})`).join(", ")}.`);
  const expected = groups.reduce((sum, group) => sum + group.rows.length * (group.rows.length - 1) / 2, 0);
  if (groupGames.length !== expected) throw new Error(`Faltam jogos de grupo na tabela: esperados ${expected}, encontrados ${groupGames.length}.`);
  const bySlot = (a: GroupMatch, b: GroupMatch) => (a.round ?? a.order ?? 0) - (b.round ?? b.order ?? 0);
  const quarters = matches.filter(match => match.stage === "quartas").sort(bySlot);
  const semis = matches.filter(match => match.stage === "semifinal").sort(bySlot);
  const finals = matches.filter(match => match.stage === "final");
  if (finals.length) throw new Error("A final já foi criada.");
  if (groups.length === 4 && !quarters.length) {
    if (semis.length) throw new Error("Já existem semifinais. Corrija a tabela antes de continuar.");
    const [a, b, c, d] = groups.map(group => group.rows);
    return [[a[0], b[1]], [c[0], d[1]], [b[0], a[1]], [d[0], c[1]]].map(([home, away]) => ({ homeTeamId: home.id, awayTeamId: away.id, stage: "quartas" }));
  }
  if (groups.length === 2 && !semis.length) {
    const [a, b] = groups.map(group => group.rows);
    return [[a[0], b[1]], [b[0], a[1]]].map(([home, away]) => ({ homeTeamId: home.id, awayTeamId: away.id, stage: "semifinal" }));
  }
  if (quarters.length && !semis.length) {
    if (quarters.length !== 4) throw new Error("As quartas de final estão incompletas.");
    return [[quarters[0], quarters[1]], [quarters[2], quarters[3]]].map(([home, away]) => ({ homeTeamId: winner(home), awayTeamId: winner(away), stage: "semifinal" }));
  }
  if (semis.length) {
    if (semis.length !== 2) throw new Error("As semifinais estão incompletas.");
    return [{ homeTeamId: winner(semis[0]), awayTeamId: winner(semis[1]), stage: "final" }];
  }
  if (groups.length === 1) return [{ homeTeamId: groups[0].rows[0].id, awayTeamId: groups[0].rows[1].id, stage: "final" }];
  throw new Error("Confira os jogos decisivos antes de continuar.");
}
