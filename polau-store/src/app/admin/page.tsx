import Link from "next/link";
import { and, count, desc, eq, gte, ne, sum } from "drizzle-orm";
import { db } from "@/db";
import { orders, ORDER_STATUSES, subscribers, users, type OrderStatus } from "@/db/schema";
import { getStoreConfig } from "@/lib/config";
import { formatDate, formatMoney, orderNumber, STATUS_LABEL } from "@/lib/format";
import { StatusPill } from "@/components/admin/StatusPill";

type Props = { searchParams: Promise<{ status?: string; page?: string }> };
const PAGE = 25;

export default async function AdminOrders({ searchParams }: Props) {
  const c = getStoreConfig();
  const m = (v: number) => formatMoney(v, c.currencySymbol);
  const sp = await searchParams;
  const status = ORDER_STATUSES.includes(sp.status as OrderStatus) ? (sp.status as OrderStatus) : undefined;
  const page = Math.max(1, Number(sp.page) || 1);

  const since = new Date(Date.now() - 30 * 24 * 3600 * 1000);
  const [[rev], [pending], [subs], [cust], list] = await Promise.all([
    db
      .select({ total: sum(orders.total), n: count() })
      .from(orders)
      .where(and(ne(orders.status, "cancelled"), gte(orders.createdAt, since))),
    db.select({ n: count() }).from(orders).where(eq(orders.status, "pending")),
    db.select({ n: count() }).from(subscribers).where(eq(subscribers.status, "subscribed")),
    db.select({ n: count() }).from(users),
    db
      .select()
      .from(orders)
      .where(status ? eq(orders.status, status) : undefined)
      .orderBy(desc(orders.createdAt))
      .limit(PAGE + 1)
      .offset((page - 1) * PAGE),
  ]);

  const stats = [
    ["Revenue · 30 days", m(Number(rev?.total ?? 0))],
    ["Orders · 30 days", String(rev?.n ?? 0)],
    ["Awaiting confirmation", String(pending?.n ?? 0)],
    ["Customers", String(cust?.n ?? 0)],
    ["Subscribers", String(subs?.n ?? 0)],
  ];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-[18px] bg-white p-5">
            <p className="text-[12px] text-mute">{k}</p>
            <p className="mt-1 text-[26px] font-semibold tracking-tight">{v}</p>
          </div>
        ))}
      </div>

      <div className="rounded-[22px] bg-white p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          {[undefined, ...ORDER_STATUSES].map((s) => (
            <Link
              key={s ?? "all"}
              href={s ? `/admin?status=${s}` : "/admin"}
              className={`rounded-full px-4 py-1.5 text-[13px] ${status === s ? "bg-accent text-white" : "bg-cloud text-ink-2 hover:text-ink"}`}
            >
              {s ? STATUS_LABEL[s] : "All"}
            </Link>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Order</th>
                <th>Date</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>City</th>
                <th>Status</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {list.slice(0, PAGE).map((o) => (
                <tr key={o.id} className="hover:bg-cloud/60">
                  <td>
                    <Link href={`/admin/orders/${o.id}`} className="font-pixel text-[12px] text-link hover:underline">
                      {orderNumber(o.id)}
                    </Link>
                  </td>
                  <td className="whitespace-nowrap text-mute">{formatDate(o.createdAt)}</td>
                  <td>{o.customerName}</td>
                  <td className="whitespace-nowrap">
                    <a href={`tel:${o.phone}`} className="hover:underline">
                      {o.phone}
                    </a>
                  </td>
                  <td>{o.city}</td>
                  <td>
                    <StatusPill status={o.status} />
                  </td>
                  <td className="text-right font-semibold whitespace-nowrap">{m(o.total)}</td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-mute">
                    No orders yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-4 flex justify-between text-[14px]">
          {page > 1 ? (
            <Link className="link" href={`/admin?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page - 1) })}`}>
              ‹ Newer
            </Link>
          ) : (
            <span />
          )}
          {list.length > PAGE && (
            <Link className="link" href={`/admin?${new URLSearchParams({ ...(status ? { status } : {}), page: String(page + 1) })}`}>
              Older ›
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
