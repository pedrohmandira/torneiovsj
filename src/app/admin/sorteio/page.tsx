import Link from "next/link";
import { asc, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { draws, players, teams } from "@/db/schema";
import { startLiveDraw, updateTeam } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { groupOptions, rosterSignature } from "@/lib/draw";
import { getTournament } from "@/lib/tournament";
import { Button, Input, Notice, PageTitle, Select, SiteHeader } from "@/components/ui";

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
  const count = Number(params.count);
  const options = groupOptions(count);
  return <><SiteHeader admin /><main className="wrap"><PageTitle eyebrow="" title="Sorteio dos times">{roster.length} inscritos</PageTitle>
    {params.erro && <Notice type="error">{params.erro}</Notice>}{params.ok && <Notice type="success">{params.ok}</Notice>}
    {unavailable ? <Notice type="error">Não foi possível carregar o sorteio. Confira a conexão com o banco.</Notice> : <>
      <section className="section"><h2>Iniciar sorteio</h2><form className="card draw-setup" method="get"><label>Quantos times<Input type="number" name="count" min="3" max={Math.min(12, roster.length)} defaultValue={params.count ?? "3"} required /></label><Button className="button button-secondary" type="submit">Escolher grupos</Button></form>
      {params.count && (options.length ? <form action={startLiveDraw} className="card draw-setup"><Input type="hidden" name="count" value={count} /><Input type="hidden" name="rosterSignature" value={rosterSignature(roster)} /><label>Grupos<Select name="groupCount">{options.map(option => <option value={option.count} key={option.count}>{option.label}</option>)}</Select></label><label className="check-row"><Input type="checkbox" name="testDraw" value="sim" /> Sorteio de teste (não salva nada)</label>{current.length > 0 && <label className="check-row replace-row"><Input type="checkbox" name="replace" value="sim" /> Confirmo substituir os times atuais no sorteio oficial</label>}<Button className="button" type="submit">Iniciar sorteio ao vivo</Button></form> : <Notice type="error">Escolha uma quantidade válida de times.</Notice>)}
      {!editable && <p className="help">O sorteio oficial não pode mais ser alterado porque o torneio já começou. O sorteio de teste continua disponível.</p>}</section>
      {current.length > 0 && <section className="section"><div className="section-head"><h2>Times atuais</h2><Link href="/times">Ver página pública</Link></div>{lastSeed && <p className="help">Última seed: <code>{lastSeed}</code> · <Link href="/sorteio">Assistir ao sorteio</Link></p>}<div className="team-admin-list">{current.map(team => <form action={updateTeam} className="team-admin-row" key={team.id}><Input type="hidden" name="id" value={team.id} /><label className="sr-only" htmlFor={`color-${team.id}`}>Cor de {team.name}</label><Input id={`color-${team.id}`} name="color" type="color" defaultValue={team.color} disabled={!editable} /><label className="sr-only" htmlFor={`name-${team.id}`}>Nome do time</label><Input id={`name-${team.id}`} name="name" defaultValue={team.name} required maxLength={80} disabled={!editable} /><span className="muted">Grupo {team.group ?? "A"}</span>{editable && <Button className="button button-secondary" type="submit">Salvar</Button>}</form>)}</div></section>}
    </>}
  </main></>;
}
