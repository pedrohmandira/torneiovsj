import { Notice, PageTitle, SiteHeader } from "@/components/ui";
import { calculateStandings } from "@/lib/standings";
import { loadResults } from "./data";

export const dynamic = "force-dynamic";
export default async function ClassificationPage() {
  let data: Awaited<ReturnType<typeof loadResults>> | null = null;
  try { data = await loadResults(); } catch { /* indisponível */ }
  const rows = data ? calculateStandings(data.teams, data.matches, data.goals) : [];
  const hasFinished = data?.matches.some(match => match.status === "encerrada");
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Torneio" title="Classificação">A tabela muda quando um jogo é encerrado.</PageTitle>
    {!data ? <Notice type="error">A classificação está indisponível agora. Tente novamente mais tarde.</Notice> : !hasFinished ? <Notice>Nenhum jogo encerrado ainda. A tabela aparece quando o primeiro jogo acabar.</Notice> : <>
      <div className="table-scroll" role="region" aria-label="Tabela completa de classificação" tabIndex={0}><table className="standings-table"><thead><tr><th scope="col">Pos.</th><th scope="col">Time</th><th scope="col">Pts</th><th scope="col">SG</th><th scope="col">J</th><th scope="col">V</th><th scope="col">E</th><th scope="col">D</th><th scope="col">GP</th><th scope="col">GC</th></tr></thead><tbody>{rows.map((row, index) => <tr key={row.id}><th scope="row">{index + 1}º</th><td className="team-name">{row.name}</td><td className="strong-number">{row.points}</td><td>{row.goalDifference > 0 ? `+${row.goalDifference}` : row.goalDifference}</td><td>{row.played}</td><td>{row.wins}</td><td>{row.draws}</td><td>{row.losses}</td><td>{row.goalsFor}</td><td>{row.goalsAgainst}</td></tr>)}</tbody></table></div>
      <p className="help">Arraste a tabela para o lado para ver todos os números.</p><p className="help">Pts: pontos. SG: saldo de gols. J: jogos. V: vitórias. E: empates. D: derrotas. GP: gols marcados. GC: gols sofridos.</p><p className="help">Em caso de empate: pontos, saldo de gols, gols marcados, confronto direto e nome do time.</p>
    </>}</main></>;
}
