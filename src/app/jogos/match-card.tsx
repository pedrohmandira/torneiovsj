import Link from "next/link";
import type { matches, teams } from "@/db/schema";

export type Game = typeof matches.$inferSelect;
export type Team = typeof teams.$inferSelect;
export const stageName = { grupo: "Fase de grupos", quartas: "Quartas de final", semifinal: "Semifinal", final: "Final", terceiro_lugar: "Terceiro lugar" };
export const statusName = { agendada: "A acontecer", em_andamento: "Rolando agora", encerrada: "Encerrada" };

export function Score({ game }: { game: Pick<Game, "homeScore" | "awayScore" | "homePenalties" | "awayPenalties"> & Partial<Pick<Game, "status">> }) {
  if (game.status === "agendada") return <>×</>;
  const penalties = game.homePenalties !== null && game.awayPenalties !== null;
  return <><span>{game.homeScore} × {game.awayScore}</span>{penalties && <small className="muted text-sm font-normal"> ({game.homePenalties} × {game.awayPenalties} nos pênaltis)</small>}</>;
}

export function MatchCard({ game, home, away, admin = false, sectionContext = false, hideStatus = false }: { game: Game; home?: Team; away?: Team; admin?: boolean; sectionContext?: boolean; hideStatus?: boolean }) {
  return <Link className={`match-card ${game.status === "em_andamento" ? "match-live" : ""}`} href={`${admin ? "/admin" : ""}/jogos/${game.id}`}>
    <span className="match-meta">Jogo {game.order}{!sectionContext && ` · ${game.stage === "grupo" ? `Grupo ${game.group ?? "A"}` : stageName[game.stage]}`}{game.stage === "grupo" && game.round ? ` · Rodada ${game.round}` : ""}</span>
    <span className="match-teams"><span className="match-team"><span className="team-dot" style={{ backgroundColor: home?.color }} />{home?.name ?? "Time indisponível"}</span><strong className="match-score" aria-label={game.status === "agendada" ? "Partida agendada, sem placar" : `Placar ${game.homeScore} a ${game.awayScore}${game.homePenalties !== null && game.awayPenalties !== null ? `, ${game.homePenalties} a ${game.awayPenalties} nos pênaltis` : ""}`}><Score game={game} /></strong><span className="match-team"><span className="team-dot" style={{ backgroundColor: away?.color }} />{away?.name ?? "Time indisponível"}</span></span>
    {!hideStatus && <span className="match-status">{statusName[game.status]}</span>}
  </Link>;
}
