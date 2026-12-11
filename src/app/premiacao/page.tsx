import { Notice, PageTitle, SiteHeader } from "@/components/ui";
import { calculateStandings } from "@/lib/standings";
import { calculateGoalkeepers, calculateScorers, goalkeeperLeaders } from "@/lib/stats";
import { amount } from "@/lib/format";
import { loadResults } from "../classificacao/data";

export const dynamic = "force-dynamic";
export default async function AwardsPage() {
  let data: Awaited<ReturnType<typeof loadResults>> | null = null;
  try { data = await loadResults(); } catch { /* indisponível */ }
  if (!data) return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Troféus" title="Premiação" /><Notice type="error">A premiação está indisponível agora. Tente novamente mais tarde.</Notice></main></>;
  const standings = calculateStandings(data.teams, data.matches, data.goals);
  const final = data.matches.find(match => match.stage === "final");
  const finalFinished = final?.status === "encerrada" && final.homeScore !== final.awayScore;
  const pointsFinished = !final && data.tournament.status === "encerrado" && standings.length >= 2 && data.matches.some(match => match.status === "encerrada");
  const decided = Boolean(finalFinished || pointsFinished);
  const championId = finalFinished ? (final.homeScore > final.awayScore ? final.homeTeamId : final.awayTeamId) : standings[0]?.id;
  const runnerId = finalFinished ? (final.homeScore > final.awayScore ? final.awayTeamId : final.homeTeamId) : standings[1]?.id;
  const teamName = (id?: string) => data.teams.find(team => team.id === id)?.name;
  const source = finalFinished ? "Resultado da final encerrada" : pointsFinished ? "Classificação final por pontos corridos" : "Classificação parcial";
  const scorers = calculateScorers(data.players, data.teams, data.memberships, data.goals, data.matches);
  const scorerLeaders = scorers.filter(row => row.goals === scorers[0]?.goals);
  const keepers = calculateGoalkeepers(data.players, data.teams, data.matches, data.goalkeepers);
  const keeperLeaders = keepers.complete ? goalkeeperLeaders(keepers.ranked) : [];
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Troféus" title="Premiação">Os quatro troféus do torneio da Vila São João.</PageTitle>
    <Notice>{decided ? source : `Líderes atuais — resultado parcial. ${source}. Nenhum campeão foi definido ainda.`}</Notice>
    <div className="award-grid"><section className="card"><h2>{decided ? "Campeão" : "Líder atual"}</h2><p className="award-name">{teamName(championId) ?? "Ainda sem resultado"}</p></section><section className="card"><h2>{decided ? "Vice-campeão" : "Segundo lugar atual"}</h2><p className="award-name">{teamName(runnerId) ?? "Ainda sem resultado"}</p></section>
    <section className="card"><h2>{decided ? "Artilheiro" : "Artilharia atual"}</h2>{scorerLeaders.length ? <><p className="award-name">{scorerLeaders.map(row => row.name).join(" e ")}</p><p>{amount(scorerLeaders[0].goals, "gol", "gols")}</p>{scorerLeaders.length > 1 && <p className="muted">Há empate a resolver entre os artilheiros.</p>}</> : <p>Nenhum gol de jogador registrado ainda.</p>}</section>
    <section className="card"><h2>{decided ? "Melhor goleiro" : "Goleiro líder atual"}</h2>{!keepers.complete ? <p>Falta registrar os goleiros de todos os jogos encerrados.</p> : keeperLeaders.length ? <><p className="award-name">{keeperLeaders.map(row => row.name).join(" e ")}</p><p>{keeperLeaders[0].average.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} gol sofrido por jogo</p>{keeperLeaders.length > 1 && <p className="muted">Há empate a resolver entre os goleiros.</p>}</> : <p>Ainda não há goleiro com jogos suficientes para o ranking.</p>}</section></div>
    {final?.status === "encerrada" && final.homeScore === final.awayScore && <Notice>A final terminou empatada. A organização precisa registrar a decisão antes de definir campeão e vice.</Notice>}
  </main></>;
}
