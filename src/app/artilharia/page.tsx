import { Notice, PageTitle, SiteHeader } from "@/components/ui";
import { calculateGoalkeepers, calculateScorers, MIN_GOALKEEPER_GAMES } from "@/lib/stats";
import { amount } from "@/lib/format";
import { loadResults } from "../classificacao/data";

export const dynamic = "force-dynamic";
export default async function ScoringPage() {
  let data: Awaited<ReturnType<typeof loadResults>> | null = null;
  try { data = await loadResults(); } catch { /* indisponível */ }
  const scorers = data ? calculateScorers(data.players, data.teams, data.memberships, data.goals, data.matches) : [];
  const keepers = data ? calculateGoalkeepers(data.players, data.teams, data.matches, data.goalkeepers) : null;
  const hasFinished = data?.matches.some(match => match.status === "encerrada");
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Destaques" title="Artilharia e goleiros">Os números contam apenas jogos encerrados.</PageTitle>
    {!data ? <Notice type="error">As estatísticas estão indisponíveis agora. Tente novamente mais tarde.</Notice> : data.teams.length === 0 ? <Notice>A artilharia e o ranking de goleiros aparecem depois do sorteio dos times e dos jogos.</Notice> : <>
      <section className="section"><h2>Artilharia</h2>{!hasFinished ? <Notice>Nenhum jogo encerrado ainda. Os artilheiros aparecem depois do primeiro jogo.</Notice> : scorers.length === 0 ? <Notice>Nenhum gol de jogador foi registrado em jogos encerrados.</Notice> : <ol className="ranking-list">{scorers.map((row, index) => <li className={index < 3 ? "podium" : ""} key={row.id}><span className="rank-position">{index + 1}º</span><span><strong>{row.name}</strong><small>{row.teamName}</small></span><b>{amount(row.goals, "gol", "gols")}</b></li>)}</ol>}</section>
      <section className="section"><h2>Melhor goleiro</h2><p className="muted">Menor média de gols sofridos por jogo, considerando quem jogou pelo menos {MIN_GOALKEEPER_GAMES} jogos. Em empate, valem mais jogos sem sofrer gol e depois mais jogos disputados.</p>{!hasFinished ? <Notice>Nenhum jogo encerrado ainda. O ranking de goleiros aparece depois dos jogos.</Notice> : !keepers?.complete ? <Notice>Falta registrar quem foi o goleiro de cada time em todos os jogos encerrados. O ranking aparece quando esses registros estiverem completos.</Notice> : keepers.ranked.length === 0 ? <Notice>Ainda não há goleiro com pelo menos {MIN_GOALKEEPER_GAMES} jogos registrados.</Notice> : <ol className="ranking-list">{keepers.ranked.map((row, index) => <li className={index < 3 ? "podium" : ""} key={row.id}><span className="rank-position">{index + 1}º</span><span><strong>{row.name}</strong><small>{row.teamName} · {amount(row.played, "jogo", "jogos")} · {row.cleanSheets} sem sofrer gol</small></span><b>{row.average.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} <small>gol sofrido/jogo</small></b></li>)}</ol>}</section>
    </>}</main></>;
}
