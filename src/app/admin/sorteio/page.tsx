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
  return <><SiteHeader admin /><main className="wrap"><PageTitle eyebrow="Administração" title="Sorteio dos times">{roster.length} inscritos. O resultado é gerado e publicado em uma única confirmação.</PageTitle>
    {params.erro && <Notice type="error">{params.erro}</Notice>}{params.ok && <Notice type="success">{params.ok}</Notice>}
    {unavailable ? <Notice type="error">Não foi possível carregar o sorteio. Confira a conexão com o banco.</Notice> : <>
      {current.length > 0 && <section className="section"><h2>Times atuais</h2><p>Os times estão publicados na <Link href="/times">página de times</Link>. {lastSeed && <>Seed do último sorteio: <code>{lastSeed}</code>. <Link href="/sorteio">Assistir ao sorteio</Link>.</>}</p><div className="stack">{current.map(team => <form action={updateTeam} className="card" key={team.id}><Input type="hidden" name="id" value={team.id} /><p>Grupo {team.group ?? "A"}</p><div className="fields"><label>Nome do time<Input name="name" defaultValue={team.name} required maxLength={80} disabled={!editable} /></label><label>Cor do time<Input name="color" type="color" defaultValue={team.color} disabled={!editable} /></label></div>{editable && <Button className="button button-secondary" type="submit">Salvar time</Button>}</form>)}</div></section>}
      {editable ? <section className="section"><h2>{current.length ? "Sortear de novo" : "Fazer o sorteio"}</h2><p>Escolha de 3 a 12 times e uma divisão com pelo menos 3 times por grupo. O sorteio será gravado e ficará visível ao público imediatamente.</p><form className="card form-card" method="get"><label>Quantos times?<Input type="number" name="count" min="3" max={Math.min(12, roster.length)} defaultValue={params.count ?? "3"} required /></label><Button className="button mt-5" type="submit">Escolher grupos</Button></form>
        {params.count && (options.length ? <form action={startLiveDraw} className="card form-card section"><Input type="hidden" name="count" value={count} /><Input type="hidden" name="rosterSignature" value={rosterSignature(roster)} /><label>Divisão dos grupos<Select name="groupCount">{options.map(option => <option value={option.count} key={option.count}>{option.label}</option>)}</Select></label>{current.length > 0 && <div className="notice notice-error my-5"><label className="flex gap-3"><Input type="checkbox" name="replace" value="sim" required /> Entendi que iniciar outro sorteio apaga os times atuais e registra um novo sorteio público.</label></div>}<Button className="button mt-5" type="submit">Iniciar sorteio ao vivo</Button></form> : <Notice type="error">Escolha uma quantidade válida de times.</Notice>)}
      </section> : <Notice>O sorteio não pode mais ser alterado porque o torneio já começou.</Notice>}
    </>}
  </main></>;
}
