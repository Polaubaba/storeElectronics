// Inserts the starting catalog. Safe to run on every start: existing products are left untouched.
import pg from "pg";
import { catalog } from "./catalog.mjs";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

let added = 0;
try {
  for (const [i, p] of catalog.entries()) {
    const { rows } = await client.query(
      `INSERT INTO product (slug, name, tagline, description, highlights, image, theme, featured, "sortOrder")
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       ON CONFLICT (slug) DO NOTHING RETURNING id`,
      [p.slug, p.name, p.tagline, p.description, JSON.stringify(p.highlights), p.image, p.theme, !!p.featured, i],
    );
    if (!rows.length) continue;
    added++;
    for (const [j, v] of p.variants.entries()) {
      await client.query(
        `INSERT INTO variant ("productId", name, sku, price, stock, "sortOrder")
         VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT (sku) DO NOTHING`,
        [rows[0].id, v.name, v.sku, v.price, v.stock, j],
      );
    }
  }

  // Promote admins listed in ADMIN_EMAILS (they still sign in with Google)
  const admins = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (admins.length) {
    await client.query(`UPDATE "user" SET role='admin' WHERE lower(email) = ANY($1)`, [admins]);
  }
  console.log(`[seed] catalog ok (${added} new products)`);
} finally {
  await client.end();
}
