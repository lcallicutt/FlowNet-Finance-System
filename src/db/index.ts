import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

declare global {
  var __flownetPool: Pool | undefined;
}

// Reuse the pool across hot reloads in dev. Works with Neon (standard
// Postgres protocol over TLS) and any local Postgres.
const pool =
  global.__flownetPool ??
  new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
  });

if (process.env.NODE_ENV !== "production") {
  global.__flownetPool = pool;
}

export const db = drizzle(pool, { schema });
