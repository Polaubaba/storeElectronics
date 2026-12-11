"use server";

import { z } from "zod";
import { db } from "@/db";
import { subscribers } from "@/db/schema";
import { sql } from "drizzle-orm";

export type SubscribeState = { ok: boolean; message: string } | null;

const schema = z.object({
  email: z.email().max(200),
  source: z.string().max(40).optional(),
});

export async function subscribe(_prev: SubscribeState, form: FormData): Promise<SubscribeState> {
  const parsed = schema.safeParse({ email: form.get("email"), source: form.get("source") ?? undefined });
  if (!parsed.success) return { ok: false, message: "Please enter a valid email address." };
  const email = parsed.data.email.toLowerCase().trim();
  await db
    .insert(subscribers)
    .values({ email, source: parsed.data.source })
    .onConflictDoUpdate({
      target: subscribers.email,
      set: { status: "subscribed", updatedAt: sql`now()` },
    });
  return { ok: true, message: "We'll only write when there's something worth reading." };
}
