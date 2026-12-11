import { Notice, PageTitle, SiteHeader } from "@/components/ui";
import { calculateStandings } from "@/lib/standings";
import { calculateGoalkeepers, calculateScorers, goalkeeperLeaders } from "@/lib/stats";
import { amount } from "@/lib/format";
import { finalDecision } from "@/lib/awards";
import { loadResults } from "../classificacao/data";

export const dynamic = "force-dynamic";
export default async function AwardsPage() {
  let data: Awaited<ReturnType<typeof loadResults>> | null = null;
  try { data = await loadResults(); } catch { /* indisponível */ }
  if (!data) return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Troféus" title="Premiação" /><Notice type="error">A premiação está indisponível agora. Tente novamente mais tarde.</Notice></main></>;
  const standings = calculateStandings(data.teams, data.matches, data.goals);
  const final = data.matches.find(match => match.stage === "final");
  const finalResult = finalDecision(final);
  const pointsFinished = !final && data.tournament.status === "encerrado" && standings.length >= 2 && data.matches.some(match => match.status === "encerrada");
  const decided = Boolean(finalResult || pointsFinished);
  const championId = finalResult?.championId ?? standings[0]?.id;
  const runnerId = finalResult?.runnerId ?? standings[1]?.id;
  const teamName = (id?: string) => data.teams.find(team => team.id === id)?.name;
  const source = finalResult ? (finalResult.byPenalties ? "Final decidida nos pênaltis" : "Resultado da final encerrada") : pointsFinished ? "Classificação final por pontos corridos" : "Classificação parcial";
  const scorers = calculateScorers(data.players, data.teams, data.memberships, data.goals, data.matches);
  const scorerLeaders = scorers.filter(row => row.goals === scorers[0]?.goals);
  const keepers = calculateGoalkeepers(data.players, data.teams, data.matches, data.goalkeepers);
  const keeperLeaders = keepers.complete ? goalkeeperLeaders(keepers.ranked) : [];
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Troféus" title="Premiação">Os quatro troféus do torneio da Vila São João.</PageTitle>
    <Notice>{decided ? source : `Líderes atuais — resultado parcial. ${source}. Nenhum campeão foi definido ainda.`}</Notice>
    <div className="award-grid"><section className="card relative overflow-hidden border-gold md:col-span-2"><span className="font-display text-5xl text-gold" aria-hidden="true">★</span><h2 className="mt-3 text-gold">{decided ? "Campeão" : "Líder atual"}</h2><p className="award-name text-4xl sm:text-5xl">{teamName(championId) ?? "Ainda sem resultado"}</p></section><section className="card"><span className="font-display text-3xl text-eagle" aria-hidden="true">◆</span><h2 className="mt-3">{decided ? "Vice-campeão" : "Segundo lugar atual"}</h2><p className="award-name">{teamName(runnerId) ?? "Ainda sem resultado"}</p></section>
    <section className="card"><span className="font-display text-3xl text-gold" aria-hidden="true">✦</span><h2 className="mt-3">{decided ? "Artilheiro" : "Artilharia atual"}</h2>{scorerLeaders.length ? <><p className="award-name">{scorerLeaders.map(row => row.name).join(" e ")}</p><p className="text-gold">{amount(scorerLeaders[0].goals, "gol", "gols")}</p>{scorerLeaders.length > 1 && <p className="muted">Há empate a resolver entre os artilheiros.</p>}</> : <p>Nenhum gol de jogador registrado ainda.</p>}</section>
    <section className="card md:col-span-2"><span className="font-display text-3xl text-gold" aria-hidden="true">✦</span><h2 className="mt-3">{decided ? "Melhor goleiro" : "Goleiro líder atual"}</h2>{!keepers.complete ? <p>Falta registrar os goleiros de todos os jogos encerrados.</p> : keeperLeaders.length ? <><p className="award-name">{keeperLeaders.map(row => row.name).join(" e ")}</p><p className="text-gold">{keeperLeaders[0].average.toLocaleString("pt-BR", { maximumFractionDigits: 2 })} gol sofrido por jogo</p>{keeperLeaders.length > 1 && <p className="muted">Há empate a resolver entre os goleiros.</p>}</> : <p>Ainda não há goleiro com jogos suficientes para o ranking.</p>}</section></div>
    {final?.status === "encerrada" && final.homeScore === final.awayScore && !finalResult && <Notice>Registre a disputa de pênaltis da final para definir o campeão.</Notice>}
  </main></>;
}
