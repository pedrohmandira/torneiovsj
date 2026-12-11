import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";
let client: ReturnType<typeof postgres> | undefined;
export function getDb() {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada");
  client ??= postgres(process.env.DATABASE_URL, { max: 5, prepare: false });
  return drizzle(client, { schema });
}
