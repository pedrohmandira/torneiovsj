import { Notice, PageTitle, SiteHeader } from "@/components/ui";
import { groupStandings } from "@/lib/groups";
import { loadResults } from "./data";

export const dynamic = "force-dynamic";
export default async function ClassificationPage() {
  let data: Awaited<ReturnType<typeof loadResults>> | null = null;
  try { data = await loadResults(); } catch { /* indisponível */ }
  const groups = data ? groupStandings(data.teams, data.matches, data.goals) : [];
  const hasFinished = data?.matches.some(match => match.stage === "grupo" && match.status === "encerrada");
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Torneio" title="Classificação">Os dois primeiros de cada grupo avançam. A tabela muda quando um jogo de grupo é encerrado.</PageTitle>
    {!data ? <Notice type="error">A classificação está indisponível agora. Tente novamente mais tarde.</Notice> : data.teams.length === 0 ? <Notice>A classificação dos grupos aparece depois do sorteio dos times.</Notice> : !hasFinished ? <Notice>Nenhum jogo de grupo encerrado ainda. A tabela aparece quando o primeiro jogo acabar.</Notice> : <>
      {groups.map(group => <section className="section" key={group.name}><h2>Grupo {group.name}</h2><p className="help">1º e 2º classificados para o mata-mata.</p><div className="table-scroll" role="region" aria-label={`Classificação do grupo ${group.name}`} tabIndex={0}><table className="standings-table"><thead><tr><th scope="col">Pos.</th><th scope="col">Time</th><th scope="col">J</th><th scope="col">V</th><th scope="col">E</th><th scope="col">D</th><th scope="col">GP</th><th scope="col">GC</th><th scope="col">SG</th><th scope="col">P</th></tr></thead><tbody>{group.rows.map((row, index) => <tr className={index < 2 ? "qualified" : ""} key={row.id}><th scope="row">{index + 1}º{index < 2 && <span className="sr-only"> · Classificado</span>}</th><td className="team-name"><span className="team-dot" style={{ backgroundColor: data.teams.find(team => team.id === row.id)?.color }} />{row.name}</td><td>{row.played}</td><td>{row.wins}</td><td>{row.draws}</td><td>{row.losses}</td><td>{row.goalsFor}</td><td>{row.goalsAgainst}</td><td>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td><td className="strong-number">{row.points}</td></tr>)}</tbody></table></div></section>)}
      <p className="help">Arraste a tabela para o lado para ver todos os números.</p><p className="help">Pts: pontos. SG: saldo de gols. J: jogos. V: vitórias. E: empates. D: derrotas. GP: gols marcados. GC: gols sofridos.</p><p className="help">Em caso de empate: pontos, saldo de gols, gols marcados, confronto direto e nome do time.</p>
    </>}</main></>;
}
