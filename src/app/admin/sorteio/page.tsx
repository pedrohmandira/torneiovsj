import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { draws, players, teams } from "@/db/schema";
import { updateTeam } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { rosterSignature } from "@/lib/draw";
import { getTournament } from "@/lib/tournament";
import { Button, Input, Notice, PageTitle, SiteHeader } from "@/components/ui";
import { DrawSetup } from "./draw-setup";

export const dynamic = "force-dynamic";
export default async function DrawPage({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string; count?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  let roster: (typeof players.$inferSelect)[] = [];
  let current: (typeof teams.$inferSelect)[] = [];
  let status = "";
  let lastSeed: string | null = null;
  let unavailable = false;
  try {
    const tournament = await getTournament(); status = tournament.status;
    const db = getDb();
    [roster, current] = await Promise.all([
      db.select().from(players).where(eq(players.tournamentId, tournament.id)).orderBy(asc(players.name)),
      db.select().from(teams).where(eq(teams.tournamentId, tournament.id)).orderBy(asc(teams.createdAt)),
    ]);
    const [latest] = await db.select().from(draws).where(eq(draws.tournamentId, tournament.id)).orderBy(desc(draws.createdAt), desc(draws.id)).limit(1);
    lastSeed = latest?.seed ?? null;
  } catch { unavailable = true; }
  const editable = ["inscricoes", "times_sorteados"].includes(status);
  const requestedCount = Number(params.count);
  const initialCount = Number.isInteger(requestedCount) && requestedCount >= 3 && requestedCount <= Math.min(12, roster.length) ? requestedCount : Math.min(12, roster.length) >= 8 ? 8 : Math.max(3, Math.min(12, roster.length));
  return <><SiteHeader admin /><main className="wrap"><PageTitle eyebrow="" title="Sorteio dos times">{roster.length} inscritos</PageTitle>
    {params.erro && <Notice type="error">{params.erro}</Notice>}{params.ok && <Notice type="success">{params.ok}</Notice>}
    {unavailable ? <Notice type="error">Não foi possível carregar o sorteio. Confira a conexão com o banco.</Notice> : <>
      <section className="section"><h2>Iniciar sorteio</h2><DrawSetup rosterCount={roster.length} signature={rosterSignature(roster)} initialCount={initialCount} hasCurrent={current.length > 0} officialAllowed={editable} /></section>
      {current.length > 0 && <section className="section"><div className="section-head"><h2>Times atuais</h2><Link className="text-link" href="/times">Ver página pública</Link></div>{lastSeed && <p className="help">Código do sorteio: <code>{lastSeed}</code> · <Link className="text-link" href="/sorteio">Assistir ao sorteio</Link></p>}{!editable && <p className="help">Times em somente leitura porque o torneio já começou.</p>}<div className="team-admin-list">{current.map(team => <form action={updateTeam} className="team-admin-row" key={team.id}><Input type="hidden" name="id" value={team.id} /><label className="sr-only" htmlFor={`color-${team.id}`}>Cor de {team.name}</label><Input id={`color-${team.id}`} name="color" type="color" defaultValue={team.color} disabled={!editable} aria-readonly={!editable} /><label className="sr-only" htmlFor={`name-${team.id}`}>Nome do time</label><Input id={`name-${team.id}`} name="name" defaultValue={team.name} required maxLength={80} disabled={!editable} aria-readonly={!editable} /><span className="muted">Grupo {team.group ?? "A"}</span>{editable && <Button className="button button-secondary" type="submit">Salvar</Button>}</form>)}</div></section>}
    </>}
  </main></>;
}
