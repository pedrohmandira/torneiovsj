import { amount } from "@/lib/format";
import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { draws } from "@/db/schema";
import { eq, asc } from "drizzle-orm";
import { getDb } from "@/db";
import { players, teams, teamPlayers } from "@/db/schema";
import { getTournament } from "@/lib/tournament";
import { PageTitle, SiteHeader, Notice } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function TeamsPage() {
  type TeamView = { id: string; name: string; color: string; members: { id: string; name: string; isGoalkeeper: boolean }[] };
  let data: TeamView[] | null = null;
  let latestDraw: { number: number; seed: string; time: string } | null = null;
  try { const tournament = await getTournament(); const rows = await getDb().select({ teamId: teams.id, teamName: teams.name, color: teams.color, playerId: players.id, playerName: players.name, isGoalkeeper: players.isGoalkeeper }).from(teams).leftJoin(teamPlayers, eq(teamPlayers.teamId, teams.id)).leftJoin(players, eq(players.id, teamPlayers.playerId)).where(eq(teams.tournamentId, tournament.id)).orderBy(asc(teams.createdAt), asc(players.name)); const map = new Map<string, TeamView>(); for (const row of rows) { if (!map.has(row.teamId)) map.set(row.teamId, { id: row.teamId, name: row.teamName, color: row.color, members: [] }); if (row.playerId && row.playerName) map.get(row.teamId)!.members.push({ id: row.playerId, name: row.playerName, isGoalkeeper: row.isGoalkeeper ?? false }); } data = [...map.values()]; const [latest] = await getDb().select().from(draws).where(eq(draws.tournamentId, tournament.id)).orderBy(desc(draws.createdAt), desc(draws.id)).limit(1); if (latest) { const [count] = await getDb().select({ count: sql<number>`count(*)` }).from(draws).where(eq(draws.tournamentId, tournament.id)); latestDraw = { number: Number(count.count), seed: latest.seed, time: new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", hour: "2-digit", minute: "2-digit" }).format(latest.createdAt) }; } } catch { /* indisponível */ }
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Times" title="Times do torneio">Os times são sorteados depois que o cadastro de jogadores fecha.</PageTitle>{latestDraw && <div className="draw-summary card mb-6"><p>Sorteio nº {latestDraw.number}, realizado às {latestDraw.time}. Código do sorteio (semente): <code className="break-all">{latestDraw.seed}</code>.</p><Link className="action-button action-secondary" href="/sorteio">Assistir ao sorteio <span aria-hidden="true">↗</span></Link></div>}{data === null ? <Notice type="error">Os times estão indisponíveis agora. Tente novamente mais tarde.</Notice> : data.length === 0 ? <Notice>Os times ainda não foram sorteados. Volte depois que o cadastro de jogadores fechar.</Notice> : <div className="team-grid">{data.map(team => <article className="team-card" style={{ "--team-color": team.color } as React.CSSProperties} key={team.id}><h2>{team.name}</h2><p className="muted">{amount(team.members.length, "jogador", "jogadores")}</p><ul>{team.members.map(p => <li key={p.id}>{p.name}{p.isGoalkeeper && <span className="tag">Goleiro</span>}</li>)}</ul></article>)}</div>}</main></>;
}
