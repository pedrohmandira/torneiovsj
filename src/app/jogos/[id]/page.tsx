import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { goals, matches, players, teams } from "@/db/schema";
import { Notice, SiteHeader } from "@/components/ui";
import { MatchCard, statusName } from "../match-card";
export const dynamic = "force-static";
export async function generateStaticParams() { return []; }

export default async function GamePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let game, teamList, goalList, playerList;
  try {
    const db = getDb();
    [game] = await db.select().from(matches).where(eq(matches.id, id)).limit(1);
    if (!game) notFound();
    [teamList, goalList, playerList] = await Promise.all([db.select().from(teams).where(eq(teams.tournamentId, game.tournamentId)), db.select().from(goals).where(eq(goals.matchId, id)).orderBy(asc(goals.createdAt), asc(goals.id)), db.select().from(players).where(eq(players.tournamentId, game.tournamentId))]);
  } catch (e) { if (e && typeof e === "object" && "digest" in e) throw e; return <><SiteHeader /><main className="wrap"><Notice type="error">Não foi possível carregar esta partida. Atualize a página em instantes.</Notice></main></>; }
  const team = (teamId: string) => teamList.find(t => t.id === teamId);
  return <><SiteHeader /><main className="wrap"><Link href="/jogos">← Todos os jogos</Link><h1 className="section">{statusName[game.status]}</h1><MatchCard game={game} home={team(game.homeTeamId)} away={team(game.awayTeamId)} /><section className="section"><h2>Gols da partida</h2>{goalList.length === 0 ? <p>Nenhum gol lançado até agora.</p> : <ol className="goal-list">{goalList.map(goal => <li key={goal.id}><strong>{playerList.find(p => p.id === goal.playerId)?.nickname || playerList.find(p => p.id === goal.playerId)?.name || "Jogador"}</strong> · {goal.isOwnGoal ? `Gol contra para ${team(goal.teamId === game.homeTeamId ? game.awayTeamId : game.homeTeamId)?.name}` : team(goal.teamId)?.name}{goal.minute !== null ? ` · ${goal.minute} min` : ""}</li>)}</ol>}</section></main></>;
}
