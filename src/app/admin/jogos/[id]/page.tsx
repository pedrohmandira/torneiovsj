import Link from "next/link";
import { asc, eq, inArray } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDb } from "@/db";
import { goals, matches, matchGoalkeepers, players, teams, teamPlayers } from "@/db/schema";
import { correctGamePenalties, removeGoal, setGameGoalkeeper, setGameStatus } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { Button, Input, Notice, Select, SiteHeader } from "@/components/ui";
import { Score, stageName, statusName } from "@/app/jogos/match-card";
import { GoalEntry } from "./goal-entry";
export const dynamic = "force-dynamic";

export default async function AdminGamePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ erro?: string; ok?: string }> }) {
  await requireAdmin(); const { id } = await params, query = await searchParams;
  let game, teamList, goalList, rosterRows, keepers;
  try {
    const db = getDb();
    [game] = await db.select({ id: matches.id, tournamentId: matches.tournamentId, homeTeamId: matches.homeTeamId, awayTeamId: matches.awayTeamId, homeScore: matches.homeScore, awayScore: matches.awayScore, homePenalties: matches.homePenalties, awayPenalties: matches.awayPenalties, order: matches.order, status: matches.status, stage: matches.stage, group: matches.group }).from(matches).where(eq(matches.id, id)).limit(1); if (!game) notFound();
    [teamList, goalList, rosterRows, keepers] = await Promise.all([
      db.select({ id: teams.id, name: teams.name, color: teams.color }).from(teams).where(inArray(teams.id, [game.homeTeamId, game.awayTeamId])),
      db.select({ id: goals.id, playerId: goals.playerId, teamId: goals.teamId, isOwnGoal: goals.isOwnGoal, minute: goals.minute, playerName: players.name, playerNickname: players.nickname }).from(goals).leftJoin(players, eq(players.id, goals.playerId)).where(eq(goals.matchId, id)).orderBy(asc(goals.createdAt), asc(goals.id)),
      db.select({ teamId: teamPlayers.teamId, id: players.id, name: players.name, nickname: players.nickname, isGoalkeeper: players.isGoalkeeper }).from(teamPlayers).innerJoin(players, eq(players.id, teamPlayers.playerId)).where(inArray(teamPlayers.teamId, [game.homeTeamId, game.awayTeamId])),
      db.select({ teamId: matchGoalkeepers.teamId, playerId: matchGoalkeepers.playerId }).from(matchGoalkeepers).where(eq(matchGoalkeepers.matchId, id)),
    ]);
  } catch (e) { if (e && typeof e === "object" && "digest" in e) throw e; return <><SiteHeader admin /><main className="wrap"><Notice type="error">Não foi possível carregar a partida. Atualize a página em instantes.</Notice></main></>; }
  const home = teamList.find(t => t.id === game.homeTeamId), away = teamList.find(t => t.id === game.awayTeamId);
  if (!home || !away) notFound();
  const roster = (teamId: string) => rosterRows.filter(p => p.teamId === teamId).sort((a,b) => Number(b.isGoalkeeper) - Number(a.isGoalkeeper) || a.name.localeCompare(b.name, "pt-BR"));
  const homePlayers = roster(home.id), awayPlayers = roster(away.id);
  const missingKeepers = [home.id, away.id].some(tid => !keepers.some(k => k.teamId === tid));
  const lastGoal = goalList.at(-1);
  const penaltyGame = game.stage !== "grupo" && game.homeScore === game.awayScore;
  return <><SiteHeader admin /><main className="wrap"><Link className="inline-flex min-h-11 items-center text-eagle" href="/admin/jogos">← Todos os jogos</Link>{query.erro && <Notice type="error">{query.erro}</Notice>}{query.ok && <Notice type="success">{query.ok}</Notice>}<p className="match-meta section text-blue">Jogo {game.order} · {game.stage === "grupo" ? `Grupo ${game.group ?? "A"}` : stageName[game.stage]} · {statusName[game.status]}</p><div className="scoreboard"><div className="scoreboard-team"><span className="team-dot" style={{ backgroundColor: home.color }} />{home.name}</div><div className="scoreboard-score" aria-label={game.status === "agendada" ? "Partida agendada, sem placar" : `Placar ${game.homeScore} a ${game.awayScore}`}><Score game={game} /></div><div className="scoreboard-team"><span className="team-dot" style={{ backgroundColor: away.color }} />{away.name}</div></div>
    <section className="section">{game.status === "agendada" && <form action={setGameStatus}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="status" value="em_andamento" /><Button className="button button-full">Iniciar partida</Button></form>}{game.status === "em_andamento" && <><GoalEntry id={id} home={home} away={away} homePlayers={homePlayers} awayPlayers={awayPlayers} />{lastGoal && <form action={removeGoal} className="section"><Input type="hidden" name="id" value={id} /><Input type="hidden" name="goalId" value={lastGoal.id} /><Button className="button button-danger button-full">Desfazer último gol</Button></form>}<details className="section"><summary>Encerrar partida</summary><form action={setGameStatus} className="card form-card"><Input type="hidden" name="id" value={id} /><Input type="hidden" name="status" value="encerrada" />{penaltyGame && <PenaltyFields home={home.name} away={away.name} />}<label><Input type="checkbox" name="confirm" value="sim" required /> Confirme que a partida terminou e o placar está certo.</label><Button className="button button-full">Encerrar partida</Button></form></details></>}</section>
    {penaltyGame && game.status === "encerrada" && <section className="section"><h2>Corrigir pênaltis</h2><form action={correctGamePenalties} className="card form-card"><Input type="hidden" name="id" value={id} /><PenaltyFields home={home.name} away={away.name} homeValue={game.homePenalties} awayValue={game.awayPenalties} /><Button className="button button-full">Salvar correção</Button></form></section>}
    <section className="section"><h2>Goleiros desta partida</h2>{missingKeepers && <Notice type="error">Escolha um goleiro de cada time. Sem isso, o prêmio de melhor goleiro não poderá ser calculado.</Notice>}<div className="stack">{[home, away].map(t => <form action={setGameGoalkeeper} className="card keeper-form" key={t.id}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="teamId" value={t.id} /><label>Goleiro do {t.name}<Select name="playerId" defaultValue={keepers.find(k => k.teamId === t.id)?.playerId ?? ""}><option value="">Ainda não escolhido</option>{roster(t.id).map(p => <option key={p.id} value={p.id}>{p.nickname || p.name}{p.isGoalkeeper ? " · goleiro cadastrado" : ""}</option>)}</Select></label><Button className="button button-secondary">Salvar goleiro</Button></form>)}</div></section>
    <section className="section"><h2>Gols da partida</h2>{goalList.length === 0 ? <p>Nenhum gol lançado até agora.</p> : <ol className="goal-list">{goalList.map(goal => <li key={goal.id}><span><strong>{goal.playerNickname || goal.playerName || "Jogador"}</strong> · {goal.isOwnGoal ? `Gol contra para ${goal.teamId === home.id ? away.name : home.name}` : goal.teamId === home.id ? home.name : away.name}{goal.minute !== null ? ` · ${goal.minute} min` : ""}</span>{game.status === "em_andamento" && <form action={removeGoal}><Input type="hidden" name="id" value={id} /><Input type="hidden" name="goalId" value={goal.id} /><Button className="button button-danger" aria-label={`Remover gol de ${goal.playerName ?? "jogador"}`}>Remover</Button></form>}</li>)}</ol>}</section></main></>;
}

function PenaltyFields({ home, away, homeValue, awayValue }: { home: string; away: string; homeValue?: number | null; awayValue?: number | null }) {
  return <><p>Os pênaltis só decidem quem passa. O placar do jogo continua igual.</p><div className="fields"><label>Pênaltis do {home}<Input type="number" name="homePenalties" min="0" step="1" inputMode="numeric" required defaultValue={homeValue ?? ""} /></label><label>Pênaltis do {away}<Input type="number" name="awayPenalties" min="0" step="1" inputMode="numeric" required defaultValue={awayValue ?? ""} /></label></div></>;
}
