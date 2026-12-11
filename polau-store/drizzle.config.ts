import { defineConfig } from "drizzle-kit";

// Used only when you change src/db/schema.ts:  npm run db:generate
export default defineConfig({
  schema: "./src/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
