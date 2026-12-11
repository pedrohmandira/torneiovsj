import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tournaments } from "@/db/schema";
export const TOURNAMENT_ID = "00000000-0000-4000-8000-000000000001";
export async function getTournament() {
  const rows = await getDb().select().from(tournaments).where(eq(tournaments.id, TOURNAMENT_ID)).limit(1);
  if (!rows[0]) throw new Error("Torneio não encontrado. Aplique as migrations.");
  return rows[0];
}
