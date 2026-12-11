import { Button } from "@/components/ui";
import { Input } from "@/components/ui";
import { randomUUID } from "node:crypto";
import { eq, asc, desc } from "drizzle-orm";
import { getDb } from "@/db";
import { draws, players, teams } from "@/db/schema";
import { confirmDraw, updateTeam } from "@/app/actions";
import { requireAdmin } from "@/lib/auth";
import { drawTeams, rosterSignature } from "@/lib/draw";
import { getTournament } from "@/lib/tournament";
import { Notice, PageTitle, SiteHeader } from "@/components/ui";
export const dynamic = "force-dynamic";
export default async function DrawPage({ searchParams }: { searchParams: Promise<{ erro?: string; ok?: string; count?: string; seed?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  let roster: (typeof players.$inferSelect)[] = []; let current: (typeof teams.$inferSelect)[] = []; let status = ""; let lastSeed: string | null = null; let unavailable = false;
  try { const tournament = await getTournament(); status = tournament.status; const db = getDb(); [roster, current] = await Promise.all([db.select().from(players).where(eq(players.tournamentId, tournament.id)).orderBy(asc(players.name)), db.select().from(teams).where(eq(teams.tournamentId, tournament.id)).orderBy(asc(teams.createdAt))]); const [latest] = await db.select().from(draws).where(eq(draws.tournamentId, tournament.id)).orderBy(desc(draws.createdAt)); lastSeed = latest?.seed ?? null; } catch { unavailable = true; }
  const editable = ["inscricoes", "times_sorteados"].includes(status);
  const count = Number(params.count);
  const seed = params.seed && /^[a-f0-9-]{36}$/.test(params.seed) ? params.seed : randomUUID();
  let preview: ReturnType<typeof drawTeams> | null = null; let previewError = "";
  if (params.count && !unavailable) try { preview = drawTeams(roster, count, seed); } catch (e) { previewError = (e as Error).message; }
  return <><SiteHeader admin /><main className="wrap"><PageTitle eyebrow="Administração" title="Sorteio dos times">{roster.length} inscritos. O sistema separa os goleiros e equilibra o tamanho dos times.</PageTitle>{params.erro && <Notice type="error">{params.erro}</Notice>}{params.ok && <Notice type="success">{params.ok}</Notice>}{unavailable ? <Notice type="error">Não foi possível carregar o sorteio. Confira a conexão com o banco.</Notice> : <>{current.length > 0 && <section className="section"><h2>Times atuais</h2><p>Os times estão publicados na página de times.{lastSeed && <> Semente do último sorteio: <code>{lastSeed}</code>.</>}</p><div className="stack">{current.map(team => <form action={updateTeam} className="card" key={team.id}><Input type="hidden" name="id" value={team.id} /><div className="fields"><label>Nome do time<Input name="name" defaultValue={team.name} required maxLength={80} disabled={!editable} /></label><label>Cor do time<Input name="color" type="color" defaultValue={team.color} disabled={!editable} /></label></div>{editable && <Button className="button button-secondary" type="submit">Salvar time</Button>}</form>)}</div></section>}{editable ? <section className="section"><h2>{current.length ? "Sortear de novo" : "Fazer o sorteio"}</h2><p>Escolha de 2 a 8 times. Cada time precisa ter pelo menos uma pessoa.</p><form className="card form-card" method="get"><div className="fields"><label>Quantos times?<Input type="number" name="count" min="2" max={Math.min(8, roster.length)} defaultValue={params.count ?? "2"} required /></label></div><Button className="button" type="submit">Ver prévia</Button></form>{previewError && <Notice type="error">{previewError}</Notice>}{preview && <div className="section"><h3>Prévia do sorteio</h3><p>Confira os nomes antes de confirmar. Um novo sorteio gera outra combinação.</p><div className="team-grid">{preview.map(team => <article className="team-card" style={{ "--team-color": team.color } as React.CSSProperties} key={team.name}><h3>{team.name}</h3><ul>{team.players.map(player => <li key={player.id}>{player.name}{player.isGoalkeeper && <span className="tag">Goleiro</span>}</li>)}</ul></article>)}</div><form action={confirmDraw} className="section"><Input type="hidden" name="count" value={count} /><Input type="hidden" name="seed" value={seed} /><Input type="hidden" name="rosterSignature" value={rosterSignature(roster)} />{current.length > 0 && <div className="notice notice-error"><label><Input type="checkbox" name="replace" value="sim" required /> Entendi que confirmar outro sorteio apaga os times atuais.</label></div>}<Button className="button" type="submit">{current.length ? "Apagar times e confirmar novo sorteio" : "Confirmar sorteio"}</Button></form></div>}</section> : <Notice>O sorteio não pode mais ser alterado porque o torneio já começou.</Notice>}</>}</main></>;
}
