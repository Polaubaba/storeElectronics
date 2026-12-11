"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { db } from "@/db";
import { subscribers } from "@/db/schema";

export async function setMyNewsletter(on: boolean) {
  const session = await auth();
  const email = session?.user?.email?.toLowerCase();
  if (!email) return;
  await db
    .insert(subscribers)
    .values({ email, name: session!.user.name, source: "account", status: on ? "subscribed" : "unsubscribed" })
    .onConflictDoUpdate({ target: subscribers.email, set: { status: on ? "subscribed" : "unsubscribed" } });
  revalidatePath("/account");
}
