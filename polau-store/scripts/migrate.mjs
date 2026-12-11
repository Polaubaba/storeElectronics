// Applies SQL migrations from ./drizzle. Runs automatically when the container starts.
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("[migrate] DATABASE_URL is not set");
  process.exit(1);
}

// Wait for Postgres to accept connections (first boot can take a few seconds)
const pool = new pg.Pool({ connectionString: url, max: 1 });
for (let i = 1; ; i++) {
  try {
    await pool.query("select 1");
    break;
  } catch (e) {
    if (i >= 30) throw e;
    console.log(`[migrate] waiting for database… (${i})`);
    await new Promise((r) => setTimeout(r, 2000));
  }
}

await migrate(drizzle(pool), { migrationsFolder: "./drizzle" });
console.log("[migrate] database is up to date");
await pool.end();
