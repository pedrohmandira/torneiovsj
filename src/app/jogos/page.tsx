import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, teams } from "@/db/schema";
import { getTournament } from "@/lib/tournament";
import { Notice, PageTitle, SiteHeader } from "@/components/ui";
import { MatchCard, type Game, type Team, stageName } from "./match-card";
export const dynamic = "force-dynamic";

export default async function GamesPage() {
  let games: Game[] = [], teamList: Team[] = [], unavailable = false;
  try { const tournament = await getTournament(); [games, teamList] = await Promise.all([getDb().select().from(matches).where(eq(matches.tournamentId, tournament.id)).orderBy(asc(matches.order)), getDb().select().from(teams).where(eq(teams.tournamentId, tournament.id))]); } catch { unavailable = true; }
  const team = (id: string) => teamList.find(t => t.id === id);
  const live = games.filter(g => g.status === "em_andamento");
  const rest = games.filter(g => g.status !== "em_andamento");
  const groups = new Map<string, Game[]>();
  for (const game of rest) { const key = game.stage === "grupo" ? `Rodada ${game.round}` : stageName[game.stage]; groups.set(key, [...(groups.get(key) ?? []), game]); }
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Torneio da vila" title="Jogos">Veja o placar e acompanhe quem fez os gols.</PageTitle>{unavailable ? <Notice type="error">Não foi possível carregar os jogos. Atualize a página em instantes.</Notice> : games.length === 0 ? <Notice>A tabela de jogos ainda não foi montada. Volte aqui depois do sorteio.</Notice> : <>{live.length > 0 && <section className="section"><h2>Rolando agora</h2><div className="stack">{live.map(g => <MatchCard key={g.id} game={g} home={team(g.homeTeamId)} away={team(g.awayTeamId)} />)}</div></section>}{[...groups].map(([label, list]) => <section className="section" key={label}><h2>{label}</h2><div className="stack">{list.map(g => <MatchCard key={g.id} game={g} home={team(g.homeTeamId)} away={team(g.awayTeamId)} />)}</div></section>)}</>}</main></>;
}
