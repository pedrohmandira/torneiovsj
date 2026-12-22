import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { draws } from "@/db/schema";
import { TOURNAMENT_ID } from "@/lib/tournament";
export const dynamic = "force-dynamic";
export async function GET() {
  try { const rows = await getDb().select({ id: draws.id }).from(draws).where(eq(draws.tournamentId, TOURNAMENT_ID)).limit(1); return Response.json({ hasDraw: rows.length > 0 }); }
  catch { return Response.json({ hasDraw: false }); }
}
