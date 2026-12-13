import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { amount } from "@/lib/format";
import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { players } from "@/db/schema";
import { addPlayer, logoutAdmin, removePlayer, updatePlayer } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { getTournament } from "@/lib/tournament";
import { Notice, PageTitle, PlayerFields, SiteHeader } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function AdminPlayers({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string }> }) {
  await requireAdmin();
  const { erro, ok } = await searchParams;
  let roster: (typeof players.$inferSelect)[] = []; let status = ""; let unavailable = false;
  try { const tournament = await getTournament(); status = tournament.status; roster = await getDb().select().from(players).where(eq(players.tournamentId, tournament.id)).orderBy(asc(players.name)); } catch { unavailable = true; }
  const open = status === "inscricoes";
  return <><SiteHeader admin /><main className="wrap"><PageTitle eyebrow="Administração" title="Jogadores">{amount(roster.length, "inscrito", "inscritos")} · {amount(roster.filter(p => p.isGoalkeeper).length, "goleiro", "goleiros")}</PageTitle>{erro && <Notice type="error">{erro}</Notice>}{ok && <Notice type="success">{ok}</Notice>}{unavailable ? <Notice type="error">Não foi possível carregar os jogadores. Confira a conexão com o banco.</Notice> : <><section className="section"><h2>Adicionar jogador</h2>{open ? <form className="card form-card" action={addPlayer}><p className="help">Cadastre apenas moradores da Vila São João ou participantes do rachão de segunda.</p><PlayerFields /><Button className="button button-full" type="submit">Adicionar à lista</Button></form> : <Notice>As inscrições estão fechadas. A lista não pode ser alterada agora.</Notice>}</section><section className="section"><div className="section-head"><h2>Lista de inscritos</h2><span className="count">{roster.length}</span></div>{roster.length === 0 ? <p>Ninguém se inscreveu ainda. Você pode adicionar alguém acima.</p> : <div className="stack">{roster.map(player => <details className="card admin-player" key={player.id}><summary>{player.name}<small>{player.isGoalkeeper ? "Goleiro" : "Jogador de linha"} · toque para {open ? "editar" : "ver"}</small></summary>{open ? <><form action={updatePlayer}><Input type="hidden" name="id" value={player.id} /><PlayerFields player={player} /><Button className="button" type="submit">Salvar alterações</Button></form><hr className="divider" /><form action={removePlayer}><Input type="hidden" name="id" value={player.id} /><Button className="button button-danger" type="submit">Remover da lista</Button></form></> : <p className="muted">{player.nickname || "Sem apelido"} · {player.phone || "Sem telefone"}</p>}</details>)}</div>}</section></>}<section className="section"><form action={logoutAdmin}><Button className="button button-secondary" type="submit">Sair da administração</Button></form></section></main></>;
}
