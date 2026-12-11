"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { and, eq, ne, sql } from "drizzle-orm";
import { z } from "zod";
import { requireAdmin } from "@/auth";
import { db } from "@/db";
import { campaigns, orderItems, orders, ORDER_STATUSES, products, subscribers, variants } from "@/db/schema";
import { getStoreConfig } from "@/lib/config";
import { mailEnabled, newsletterEmail, sendMail } from "@/lib/mail";
import { IMAGE_TYPES, MAX_UPLOAD_BYTES, UPLOADS_DIR } from "@/lib/uploads";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";

const toMinor = (v: FormDataEntryValue | null) => Math.max(0, Math.round(parseFloat(String(v ?? "0")) * 100) || 0);
const toInt = (v: FormDataEntryValue | null, d = 0) => {
  const n = parseInt(String(v ?? ""), 10);
  return Number.isFinite(n) ? n : d;
};
const str = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/* ───────── Orders ───────── */

export async function updateOrder(form: FormData) {
  await requireAdmin();
  const id = toInt(form.get("id"));
  const status = z.enum(ORDER_STATUSES).parse(form.get("status"));
  const paymentStatus = z.enum(["unpaid", "paid", "refunded"]).parse(form.get("paymentStatus"));
  const adminNote = str(form.get("adminNote")) || null;

  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(orders).where(eq(orders.id, id));
    if (!before) return;
    await tx.update(orders).set({ status, paymentStatus, adminNote }).where(eq(orders.id, id));
    // return stock when an order gets cancelled; take it again if un-cancelled
    const delta = before.status !== "cancelled" && status === "cancelled" ? 1 : before.status === "cancelled" && status !== "cancelled" ? -1 : 0;
    if (delta) {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, id));
      for (const i of items)
        if (i.variantId)
          await tx
            .update(variants)
            .set({ stock: sql`${variants.stock} + ${delta * i.quantity}` })
            .where(eq(variants.id, i.variantId));
    }
  });
  revalidatePath("/admin");
  revalidatePath(`/admin/orders/${id}`);
  redirect(`/admin/orders/${id}?saved=1`);
}

/* ───────── Products ───────── */

export async function saveProduct(form: FormData) {
  await requireAdmin();
  const id = str(form.get("id"));
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) throw new Error("Product not found");

  await db
    .update(products)
    .set({
      name: str(form.get("name")) || p.name,
      tagline: str(form.get("tagline")),
      description: str(form.get("description")),
      highlights: str(form.get("highlights"))
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      image: str(form.get("image")) || p.image,
      theme: form.get("theme") === "dark" ? "dark" : "light",
      featured: form.get("featured") === "on",
      active: form.get("active") === "on",
      sortOrder: toInt(form.get("sortOrder"), p.sortOrder),
    })
    .where(eq(products.id, id));

  const existing = await db.select().from(variants).where(eq(variants.productId, id));
  for (const v of existing) {
    const k = (f: string) => form.get(`v_${v.id}_${f}`);
    if (k("delete") === "on") {
      await db.delete(variants).where(eq(variants.id, v.id));
      continue;
    }
    if (k("name") === null) continue;
    const sku = str(k("sku")) || v.sku;
    const clash = await db.select().from(variants).where(and(eq(variants.sku, sku), ne(variants.id, v.id)));
    await db
      .update(variants)
      .set({
        name: str(k("name")) || v.name,
        sku: clash.length ? v.sku : sku,
        price: toMinor(k("price")),
        compareAtPrice: str(k("compare")) ? toMinor(k("compare")) : null,
        stock: Math.max(0, toInt(k("stock"), v.stock)),
        active: k("active") === "on",
        sortOrder: toInt(k("sort"), v.sortOrder),
      })
      .where(eq(variants.id, v.id));
  }

  const newName = str(form.get("new_name"));
  if (newName) {
    await db
      .insert(variants)
      .values({
        productId: id,
        name: newName,
        sku: str(form.get("new_sku")) || `${p.slug.toUpperCase()}-${Date.now().toString(36).toUpperCase()}`,
        price: toMinor(form.get("new_price")),
        stock: Math.max(0, toInt(form.get("new_stock"))),
        sortOrder: existing.length,
      })
      .onConflictDoNothing();
  }

  revalidatePath("/", "layout");
  redirect(`/admin/products?saved=${p.slug}#${p.slug}`);
}

export async function createProduct(form: FormData) {
  await requireAdmin();
  const name = str(form.get("name"));
  if (!name) redirect("/admin/products?error=name");
  const slug =
    str(form.get("slug")) ||
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
  const [p] = await db
    .insert(products)
    .values({
      slug,
      name,
      tagline: str(form.get("tagline")) || name,
      description: str(form.get("description")) || "",
      image: str(form.get("image")) || "pixel:breadboard",
      active: false, // start hidden — add variants, then switch it on
      sortOrder: 100,
    })
    .onConflictDoNothing()
    .returning();
  revalidatePath("/admin/products");
  redirect(p ? `/admin/products?saved=${p.slug}#${p.slug}` : "/admin/products?error=slug");
}

export async function uploadProductPhoto(form: FormData) {
  await requireAdmin();
  const id = str(form.get("id"));
  const file = form.get("photo");
  const [p] = await db.select().from(products).where(eq(products.id, id));
  if (!p) throw new Error("Product not found");
  if (!(file instanceof File) || file.size === 0) redirect(`/admin/products?error=nofile#${p.slug}`);
  const ext = IMAGE_TYPES[file.type];
  if (!ext) redirect(`/admin/products?error=type#${p.slug}`);
  if (file.size > MAX_UPLOAD_BYTES) redirect(`/admin/products?error=size#${p.slug}`);

  await mkdir(UPLOADS_DIR, { recursive: true });
  const name = `${p.slug}-${randomUUID().slice(0, 8)}${ext}`;
  await writeFile(path.join(UPLOADS_DIR, name), Buffer.from(await file.arrayBuffer()));
  await db.update(products).set({ image: `/uploads/${name}` }).where(eq(products.id, id));
  revalidatePath("/", "layout");
  redirect(`/admin/products?saved=${p.slug}#${p.slug}`);
}

/* ───────── Newsletter ───────── */

export type CampaignState = { ok: boolean; message: string } | null;

export async function sendCampaign(_prev: CampaignState, form: FormData): Promise<CampaignState> {
  const admin = await requireAdmin();
  const subject = str(form.get("subject"));
  const body = str(form.get("body"));
  const testOnly = form.get("mode") === "test";
  if (!subject || !body) return { ok: false, message: "Subject and message are both required." };
  if (!mailEnabled()) return { ok: false, message: "Email isn't configured. Set the SMTP_* variables first." };

  const c = getStoreConfig();
  const list = testOnly
    ? [{ email: admin.email!, token: "test" }]
    : await db
        .select({ email: subscribers.email, token: subscribers.token })
        .from(subscribers)
        .where(eq(subscribers.status, "subscribed"));

  let sent = 0;
  for (const s of list) {
    const unsub = `${c.siteUrl}/unsubscribe?token=${s.token}`;
    try {
      await sendMail({
        to: s.email,
        subject,
        html: newsletterEmail(subject, body, unsub),
        text: `${body}\n\n—\nUnsubscribe: ${unsub}`,
        headers: { "List-Unsubscribe": `<${unsub}>` },
      });
      sent++;
    } catch (e) {
      console.error("[newsletter] failed for", s.email, e);
    }
  }
  if (!testOnly) {
    await db.insert(campaigns).values({ subject, body, recipients: sent });
    revalidatePath("/admin/newsletter");
  }
  return {
    ok: true,
    message: testOnly ? `Test sent to ${admin.email}.` : `Sent to ${sent} of ${list.length} subscribers.`,
  };
}

export async function removeSubscriber(form: FormData) {
  await requireAdmin();
  await db.delete(subscribers).where(eq(subscribers.id, str(form.get("id"))));
  revalidatePath("/admin/newsletter");
}
