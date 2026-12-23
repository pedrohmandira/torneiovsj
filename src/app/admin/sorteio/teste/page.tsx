import { asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { draws, players } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { drawTeamsWithTrace } from "@/lib/draw";
import { getTournament } from "@/lib/tournament";
import type { LiveDraw } from "@/lib/live-draw";
import { LiveDrawPlayer } from "@/app/sorteio/player";
import { Notice, SiteHeader } from "@/components/ui";

export const dynamic = "force-dynamic";
export default async function TestDrawPage({ searchParams }: { searchParams: Promise<{ count?: string; groupCount?: string; seed?: string }> }) {
  await requireAdmin();
  const params = await searchParams;
  let draw: LiveDraw | null = null;
  try {
    const tournament = await getTournament();
    const roster = await getDb().select({ id: players.id, name: players.name, isGoalkeeper: players.isGoalkeeper }).from(players).where(eq(players.tournamentId, tournament.id)).orderBy(asc(players.name));
    const trace = drawTeamsWithTrace(roster, Number(params.count), params.seed ?? "", Number(params.groupCount));
    const history = await getDb().select({ id: draws.id }).from(draws).where(eq(draws.tournamentId, tournament.id));
    draw = { number: history.length + 1, seed: params.seed ?? "", createdAt: new Date().toISOString(), groupCount: Number(params.groupCount), teams: trace.teams.map((team, i) => ({ ...team, id: `test-${i}` })), assignments: trace.assignments, groupOrder: trace.groupOrder, replaySource: "algorithm" };
  } catch { /* Invalid preview parameters or unavailable database. */ }
  return <><SiteHeader admin /><main className="wrap">{draw ? <LiveDrawPlayer draw={draw} test /> : <Notice type="error">Não foi possível montar o sorteio de teste. Volte e confira os jogadores.</Notice>}</main></>;
}
