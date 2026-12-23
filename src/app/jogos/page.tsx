import { asc, eq } from "drizzle-orm";
import Link from "next/link";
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
  for (const game of rest.filter(g => g.stage === "grupo")) {
    const name = game.group ?? "A";
    groups.set(name, [...(groups.get(name) ?? []), game]);
  }
  const knockout = new Map<Game["stage"], Game[]>();
  for (const game of rest.filter(g => g.stage !== "grupo")) knockout.set(game.stage, [...(knockout.get(game.stage) ?? []), game]);
  return <><SiteHeader /><main className="wrap"><PageTitle eyebrow="Torneio da vila" title="Jogos">Veja o placar e acompanhe quem fez os gols.</PageTitle>{unavailable ? <Notice type="error">Não foi possível carregar os jogos. Atualize a página em instantes.</Notice> : games.length === 0 ? <Notice>A tabela de jogos ainda não foi montada. Volte aqui depois do sorteio.</Notice> : <>
    {groups.size > 1 && <nav aria-label="Ir para um grupo" className="game-jump section">{[...groups.keys()].sort().map(name => <Link href={`#grupo-${name}`} key={name} className="button button-secondary">Grupo {name}</Link>)}</nav>}
    {live.length > 0 && <section className="section"><h2>Rolando agora</h2><div className="match-list">{live.map(g => <MatchCard key={g.id} game={g} home={team(g.homeTeamId)} away={team(g.awayTeamId)} hideStatus />)}</div></section>}
    {[...groups].sort(([a], [b]) => a.localeCompare(b)).map(([name, list]) => <section className="section" id={`grupo-${name}`} key={name}><h2>Grupo {name}</h2><div className="match-list">{list.map(g => <MatchCard key={g.id} game={g} home={team(g.homeTeamId)} away={team(g.awayTeamId)} sectionContext />)}</div></section>)}
    {[...knockout].map(([stage, list]) => <section className="section" key={stage}><h2>{stageName[stage]}</h2><div className="match-list">{list.map(g => <MatchCard key={g.id} game={g} home={team(g.homeTeamId)} away={team(g.awayTeamId)} sectionContext />)}</div></section>)}
  </>}</main></>;
}
