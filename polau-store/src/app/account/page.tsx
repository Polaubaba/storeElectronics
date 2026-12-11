import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { auth, signOut } from "@/auth";
import { db } from "@/db";
import { orders, subscribers } from "@/db/schema";
import { getStoreConfig } from "@/lib/config";
import { formatDate, formatMoney, orderNumber, STATUS_LABEL } from "@/lib/format";
import { NewsletterToggle } from "@/components/NewsletterToggle";

export const metadata: Metadata = { title: "Account" };

export default async function AccountPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin?callbackUrl=/account");
  const c = getStoreConfig();
  const list = await db.select().from(orders).where(eq(orders.userId, session.user.id)).orderBy(desc(orders.createdAt));
  const [sub] = session.user.email
    ? await db.select().from(subscribers).where(eq(subscribers.email, session.user.email.toLowerCase()))
    : [];

  return (
    <div className="bg-cloud">
      <div className="container-x pt-14 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-5">
            {session.user.image && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={session.user.image} alt="" className="h-16 w-16 rounded-full" referrerPolicy="no-referrer" />
            )}
            <div>
              <h1 className="h-section">Hi, {session.user.name?.split(" ")[0] ?? "there"}.</h1>
              <p className="mt-1 text-mute">{session.user.email}</p>
            </div>
          </div>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/" });
            }}
          >
            <button className="btn-secondary btn-sm">Sign out</button>
          </form>
        </div>

        <h2 className="mt-14 text-[24px] font-semibold tracking-tight">Your orders</h2>
        {list.length === 0 ? (
          <div className="mt-5 rounded-[22px] bg-white p-10 text-center">
            <p className="text-[17px] text-ink-2">You haven&apos;t placed any orders yet.</p>
            <Link href="/shop" className="btn-primary mt-6">
              Start Shopping
            </Link>
          </div>
        ) : (
          <ul className="mt-5 space-y-3">
            {list.map((o) => (
              <li key={o.id}>
                <Link
                  href={`/orders/${o.id}`}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[18px] bg-white p-6 transition-shadow hover:shadow-[0_6px_24px_rgba(0,0,0,0.08)]"
                >
                  <div>
                    <p className="font-pixel text-[13px]">{orderNumber(o.id)}</p>
                    <p className="mt-1 text-[14px] text-mute">{formatDate(o.createdAt)}</p>
                  </div>
                  <span
                    className={`rounded-full px-3 py-1 text-[13px] ${
                      o.status === "cancelled"
                        ? "bg-[#fff2f2] text-[#b00000]"
                        : o.status === "delivered"
                          ? "bg-[#eafbea] text-[#006b06]"
                          : "bg-[#eaf3ff] text-accent"
                    }`}
                  >
                    {STATUS_LABEL[o.status]}
                  </span>
                  <p className="text-[17px] font-semibold">{formatMoney(o.total, c.currencySymbol)}</p>
                </Link>
              </li>
            ))}
          </ul>
        )}

        <h2 className="mt-14 text-[24px] font-semibold tracking-tight">Newsletter</h2>
        <div className="mt-5 rounded-[22px] bg-white p-6 sm:p-8">
          <NewsletterToggle subscribed={sub?.status === "subscribed"} />
        </div>
      </div>
    </div>
  );
}
