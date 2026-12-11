import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { goals, matches, matchGoalkeepers, players, teams, teamPlayers } from "@/db/schema";
import { removeGoal, setGameGoalkeeper, setGameStatus } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { Button, Input, Notice, Select, SiteHeader } from "@/components/ui";
import { statusName } from "@/app/jogos/match-card";
import { GoalEntry } from "./goal-entry";
export const dynamic = "force-dynamic";

export default async function AdminGamePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; ok?: string }> }) {
  await requireAdmin(); const { id } = await params, query = await searchParams;
  let game, teamList, goalList, playerList, memberships, keepers;
  try {
    [game] = await getDb().select().from(matches).where(eq(matches.id, id)).limit(1); if (!game) notFound();
    [teamList, goalList, playerList, memberships, keepers] = await Promise.all([getDb().select().from(teams).where(eq(teams.tournamentId, game.tournamentId)), getDb().select().from(goals).where(eq(goals.matchId, id)).orderBy(asc(goals.createdAt), asc(goals.id)), getDb().select().from(players).where(eq(players.tournamentId, game.tournamentId)), getDb().select().from(teamPlayers), getDb().select().from(matchGoalkeepers).where(eq(matchGoalkeepers.matchId, id))]);
  } catch (e) { if (e && typeof e === "object" && "digest" in e) throw e; return <><SiteHeader admin /><main className="wrap"><Notice type="error">Não foi possível carregar a partida. Atualize a página em instantes.</Notice></main></>; }
  const home = teamList.find(t => t.id === game.homeTeamId), away = teamList.find(t => t.id === game.awayTeamId);
  if (!home || !away) notFound();
  const roster = (teamId: string) => playerList.filter(p => memberships.some(m => m.teamId === teamId && m.playerId === p.id)).sort((a,b) => Number(b.isGoalkeeper) - Number(a.isGoalkeeper) || a.name.localeCompare(b.name, "pt-BR"));
  const homePlayers = roster(home.id), awayPlayers = roster(away.id);
  const missingKeepers = [home.id, away.id].some(tid => !keepers.some(k => k.teamId === tid));
  const lastGoal = goalList.at(-1);
  return <><SiteHeader admin /><main className="wrap"><Link href="/admin/jogos">← Todos os jogos</Link>{query.erro && <Notice type="error">{query.erro}</Notice>}{query.ok && <Notice type="success">{query.ok}</Notice>}<p className="match-meta section">Jogo {game.order} · {statusName[game.status]}</p><div className="scoreboard"><div className="scoreboard-team"><span className="team-dot" style={{ backgroundColor: home.color }} />{home.name}</div><div className="scoreboard-score" aria-label={`Placar ${game.homeScore} a ${game.awayScore}`}>{game.homeScore} × {game.awayScore}</div><div className="scoreboard-team"><span className="team-dot" style={{ backgroundColor: away.color }} />{away.name}</div></div>
    <section className="section">{game.status === "agendada" && <form action={setGameStatus}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="status" value="em_andamento" /><Button className="button button-full">Iniciar partida</Button></form>}{game.status === "em_andamento" && <><GoalEntry id={id} home={home} away={away} homePlayers={homePlayers} awayPlayers={awayPlayers} />{lastGoal && <form action={removeGoal} className="section"><Input type="hidden" name="id" value={id} /><Input type="hidden" name="goalId" value={lastGoal.id} /><Button className="button button-danger button-full">Desfazer último gol</Button></form>}<details className="section"><summary>Encerrar partida</summary><form action={setGameStatus} className="card"><Input type="hidden" name="id" value={id} /><Input type="hidden" name="status" value="encerrada" /><label><Input type="checkbox" name="confirm" value="sim" required /> Confirme que a partida terminou e o placar está certo.</label><Button className="button button-full">Encerrar partida</Button></form></details></>}</section>
    <section className="section"><h2>Goleiros desta partida</h2>{missingKeepers && <Notice type="error">Escolha um goleiro de cada time. Sem isso, o prêmio de melhor goleiro não poderá ser calculado.</Notice>}<div className="stack">{[home, away].map(t => <form action={setGameGoalkeeper} className="card keeper-form" key={t.id}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="teamId" value={t.id} /><label>Goleiro do {t.name}<Select name="playerId" defaultValue={keepers.find(k => k.teamId === t.id)?.playerId ?? ""}><option value="">Ainda não escolhido</option>{roster(t.id).map(p => <option key={p.id} value={p.id}>{p.nickname || p.name}{p.isGoalkeeper ? " · goleiro cadastrado" : ""}</option>)}</Select></label><Button className="button button-secondary">Salvar goleiro</Button></form>)}</div></section>
    <section className="section"><h2>Gols da partida</h2>{goalList.length === 0 ? <p>Nenhum gol lançado até agora.</p> : <ol className="goal-list">{goalList.map(goal => <li key={goal.id}><span><strong>{playerList.find(p => p.id === goal.playerId)?.nickname || playerList.find(p => p.id === goal.playerId)?.name || "Jogador"}</strong> · {goal.isOwnGoal ? `Gol contra para ${teamList.find(t => t.id === (goal.teamId === home.id ? away.id : home.id))?.name}` : teamList.find(t => t.id === goal.teamId)?.name}{goal.minute !== null ? ` · ${goal.minute} min` : ""}</span>{game.status === "em_andamento" && <form action={removeGoal}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="goalId" value={goal.id} /><Button className="button button-danger" aria-label={`Remover gol de ${playerList.find(p => p.id === goal.playerId)?.name ?? "jogador"}`}>Remover</Button></form>}</li>)}</ol>}</section></main></>;
}
