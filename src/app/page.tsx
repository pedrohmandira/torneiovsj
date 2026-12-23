import Image from "next/image";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { matches, teams } from "@/db/schema";
import { getTournament } from "@/lib/tournament";
import { MatchCard } from "./jogos/match-card";
import { SiteHeader } from "@/components/ui";
export const dynamic = "force-dynamic";
const statusName: Record<string, string> = { inscricoes: "Inscrições", times_sorteados: "Times sorteados", em_andamento: "Em andamento", encerrado: "Encerrado" };
export default async function Home() {
  let status = "Inscrições";
  let games: (typeof matches.$inferSelect)[] = [];
  let teamList: (typeof teams.$inferSelect)[] = [];
  try { const tournament = await getTournament(); status = statusName[tournament.status] ?? "Inscrições"; [games, teamList] = await Promise.all([getDb().select().from(matches).where(eq(matches.tournamentId, tournament.id)).orderBy(desc(matches.order)), getDb().select().from(teams).where(eq(teams.tournamentId, tournament.id))]); } catch { /* Home remains available while data is unavailable. */ }
  const upcoming = games.filter(game => game.status !== "encerrada").reverse().slice(0, 3);
  const recent = games.filter(game => game.status === "encerrada").slice(0, 3);
  const team = (id: string) => teamList.find(row => row.id === id);
  return <><SiteHeader /><main className="wrap home-main"><section className="tournament-card"><Image src="/marca/escudo.png" alt="Escudo do Vila São João Futebol Clube" width={76} height={76} priority /><div><h1>Vila São João</h1><p>Torneio de Futebol Society · 27/12/2026</p><span className="status-pill">{status}</span></div></section><div className="home-content"><section className="section"><h2>Próximos jogos</h2>{upcoming.length ? <div className="match-list">{upcoming.map(game => <MatchCard key={game.id} game={game} home={team(game.homeTeamId)} away={team(game.awayTeamId)} />)}</div> : <p className="empty-panel">Nenhum jogo agendado.</p>}</section><section className="section"><h2>Últimos resultados</h2>{recent.length ? <div className="match-list">{recent.map(game => <MatchCard key={game.id} game={game} home={team(game.homeTeamId)} away={team(game.awayTeamId)} />)}</div> : <p className="empty-panel">Os resultados aparecerão aqui após os jogos.</p>}</section></div><section className="section"><h2>Acompanhe o torneio</h2><div className="quick-links"><Link href="/sorteio">Sorteio</Link><Link href="/times">Times</Link><Link href="/jogos">Jogos</Link><Link href="/classificacao">Classificação</Link><Link href="/artilharia">Artilharia</Link><Link href="/premiacao">Premiação</Link></div></section></main></>;
}
