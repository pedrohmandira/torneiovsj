import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import * as schema from "./schema";
let localClient: ReturnType<typeof postgres> | undefined;
export function getDb() {
  if (process.env.NODE_ENV === "development" && process.env.DATABASE_URL) {
    localClient ??= postgres(process.env.DATABASE_URL, { max: 5, prepare: false });
    return drizzle(localClient, { schema });
  }
  let connectionString: string | undefined;
  try {
    connectionString = (getCloudflareContext().env as { HYPERDRIVE?: { connectionString: string } }).HYPERDRIVE?.connectionString;
  } catch {
    // O Next.js tradicional e a etapa de build não têm contexto de Worker.
  }
  if (connectionString) {
    // O pool de conexões é administrado pelo Hyperdrive. Evita estado global entre requisições.
    return drizzle(postgres(connectionString, { max: 5, fetch_types: false }), { schema });
  }
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL não configurada");
  localClient ??= postgres(process.env.DATABASE_URL, { max: 5, prepare: false });
  return drizzle(localClient, { schema });
}
