import { desc } from "drizzle-orm";
import { auth } from "@/auth";
import { db } from "@/db";
import { subscribers } from "@/db/schema";

export const dynamic = "force-dynamic";

/** CSV export of newsletter subscribers (admins only). */
export async function GET() {
  const session = await auth();
  if (session?.user?.role !== "admin") return new Response("Forbidden", { status: 403 });
  const rows = await db.select().from(subscribers).orderBy(desc(subscribers.createdAt));
  const q = (v: string | null) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const csv = [
    "email,name,status,source,subscribed_at",
    ...rows.map((r) => [q(r.email), q(r.name), r.status, q(r.source), r.createdAt.toISOString()].join(",")),
  ].join("\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="subscribers-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
