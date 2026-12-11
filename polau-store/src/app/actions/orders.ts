"use server";

import { z } from "zod";
import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products, subscribers, users, variants } from "@/db/schema";
import { auth } from "@/auth";
import { shippingFor } from "@/lib/config";
import { orderEmail, sendMail } from "@/lib/mail";

const itemsSchema = z
  .array(z.object({ variantId: z.string().min(1).max(64), quantity: z.number().int().min(1).max(99) }))
  .max(50);

export type QuoteLine = {
  variantId: string;
  slug: string;
  productName: string;
  variantName: string;
  image: string;
  price: number;
  quantity: number;
  stock: number;
  available: boolean;
};

/** Authoritative prices & stock for the items in a bag. */
export async function quoteCart(input: { variantId: string; quantity: number }[]) {
  const items = itemsSchema.parse(input);
  if (!items.length) return { lines: [] as QuoteLine[], subtotal: 0, shipping: 0, total: 0 };
  const rows = await db
    .select({ v: variants, p: products })
    .from(variants)
    .innerJoin(products, eq(products.id, variants.productId))
    .where(inArray(variants.id, items.map((i) => i.variantId)));

  const lines: QuoteLine[] = [];
  for (const i of items) {
    const r = rows.find((x) => x.v.id === i.variantId);
    if (!r) continue; // product deleted → drop from bag
    const available = r.v.active && r.p.active && r.v.stock >= i.quantity;
    lines.push({
      variantId: r.v.id,
      slug: r.p.slug,
      productName: r.p.name,
      variantName: r.v.name,
      image: r.p.image,
      price: r.v.price,
      quantity: i.quantity,
      stock: r.p.active && r.v.active ? r.v.stock : 0,
      available,
    });
  }
  const subtotal = lines.reduce((n, l) => n + l.price * l.quantity, 0);
  const shipping = shippingFor(subtotal);
  return { lines, subtotal, shipping, total: subtotal + shipping };
}

const checkoutSchema = z.object({
  items: itemsSchema.min(1, "Your bag is empty."),
  name: z.string().trim().min(2, "Please enter your full name.").max(100),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9][0-9\s-]{6,19}$/, "Please enter a valid phone number."),
  address: z.string().trim().min(6, "Please enter your full delivery address.").max(300),
  city: z.string().trim().min(2, "Please enter your city.").max(80),
  postcode: z.string().trim().max(12).optional().or(z.literal("")),
  note: z.string().trim().max(500).optional().or(z.literal("")),
  subscribe: z.boolean().optional(),
  remember: z.boolean().optional(),
});

export type PlaceOrderResult = { ok: true; orderId: number } | { ok: false; error: string };

class StockError extends Error {}

export async function placeOrder(input: z.input<typeof checkoutSchema>): Promise<PlaceOrderResult> {
  const session = await auth();
  if (!session?.user?.id || !session.user.email) return { ok: false, error: "Please sign in to place your order." };

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Please check your details." };
  const d = parsed.data;

  // merge duplicate lines
  const merged = new Map<string, number>();
  d.items.forEach((i) => merged.set(i.variantId, (merged.get(i.variantId) ?? 0) + i.quantity));

  try {
    const order = await db.transaction(async (tx) => {
      const lines: (typeof orderItems.$inferInsert)[] = [];
      let subtotal = 0;
      for (const [variantId, quantity] of merged) {
        // atomically reserve stock — fails if not enough left
        const [v] = await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} - ${quantity}` })
          .where(and(eq(variants.id, variantId), eq(variants.active, true), gte(variants.stock, quantity)))
          .returning();
        if (!v) {
          const [info] = await tx
            .select({ name: products.name, vname: variants.name, stock: variants.stock })
            .from(variants)
            .innerJoin(products, eq(products.id, variants.productId))
            .where(eq(variants.id, variantId));
          throw new StockError(
            info
              ? `Only ${Math.max(0, info.stock)} left of ${info.name} (${info.vname}). Please update your bag.`
              : "An item in your bag is no longer available.",
          );
        }
        const [p] = await tx.select().from(products).where(eq(products.id, v.productId));
        if (!p?.active) throw new StockError(`${p?.name ?? "An item"} is no longer available.`);
        subtotal += v.price * quantity;
        lines.push({
          orderId: 0,
          productId: p.id,
          variantId: v.id,
          productName: p.name,
          variantName: v.name,
          sku: v.sku,
          image: p.image,
          unitPrice: v.price,
          quantity,
        });
      }
      const shipping = shippingFor(subtotal);
      const [o] = await tx
        .insert(orders)
        .values({
          userId: session.user.id,
          subtotal,
          shipping,
          total: subtotal + shipping,
          customerName: d.name,
          email: session.user.email!,
          phone: d.phone,
          address: d.address,
          city: d.city,
          postcode: d.postcode || null,
          note: d.note || null,
        })
        .returning();
      const items = await tx
        .insert(orderItems)
        .values(lines.map((l) => ({ ...l, orderId: o.id })))
        .returning();

      if (d.remember !== false) {
        await tx
          .update(users)
          .set({ phone: d.phone, address: d.address, city: d.city })
          .where(eq(users.id, session.user.id));
      }
      if (d.subscribe) {
        await tx
          .insert(subscribers)
          .values({ email: session.user.email!.toLowerCase(), name: d.name, source: "checkout" })
          .onConflictDoUpdate({ target: subscribers.email, set: { status: "subscribed" } });
      }
      return { o, items };
    });

    // Notifications (never block the order on email problems)
    const adminTo = process.env.ORDER_NOTIFY_EMAIL || (process.env.ADMIN_EMAILS || "").split(",")[0]?.trim();
    await Promise.allSettled([
      sendMail({ to: order.o.email, ...orderEmail(order.o, order.items) }),
      adminTo ? sendMail({ to: adminTo, ...orderEmail(order.o, order.items, true) }) : Promise.resolve(),
    ]);

    return { ok: true, orderId: order.o.id };
  } catch (e) {
    if (e instanceof StockError) return { ok: false, error: e.message };
    console.error("[order] failed", e);
    return { ok: false, error: "Something went wrong placing your order. Please try again." };
  }
}

/** Customers may cancel their own order while it is still pending. Stock is returned. */
export async function cancelMyOrder(orderId: number) {
  const session = await auth();
  if (!session?.user?.id) return { ok: false };
  return db.transaction(async (tx) => {
    const [o] = await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, orderId), eq(orders.userId, session.user.id), eq(orders.status, "pending")))
      .returning();
    if (!o) return { ok: false };
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, o.id));
    for (const i of items) {
      if (i.variantId)
        await tx
          .update(variants)
          .set({ stock: sql`${variants.stock} + ${i.quantity}` })
          .where(eq(variants.id, i.variantId));
    }
    return { ok: true };
  });
}
