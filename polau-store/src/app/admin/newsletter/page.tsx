import { count, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { campaigns, subscribers } from "@/db/schema";
import { mailEnabled } from "@/lib/mail";
import { formatDate } from "@/lib/format";
import { removeSubscriber } from "../actions";
import { CampaignComposer } from "@/components/admin/CampaignComposer";

export default async function AdminNewsletter() {
  const [[active], list, history] = await Promise.all([
    db.select({ n: count() }).from(subscribers).where(eq(subscribers.status, "subscribed")),
    db.select().from(subscribers).orderBy(desc(subscribers.createdAt)).limit(200),
    db.select().from(campaigns).orderBy(desc(campaigns.sentAt)).limit(20),
  ]);

  return (
    <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
      <div className="space-y-6">
        <div className="rounded-[22px] bg-white p-6">
          <h2 className="text-[21px] font-semibold tracking-tight">Write a newsletter</h2>
          <p className="mt-1 text-[14px] text-mute">
            Goes to {active?.n ?? 0} active subscribers. Every email includes a one-click unsubscribe link.
          </p>
          {!mailEnabled() && (
            <p className="mt-4 rounded-xl bg-[#fff6e5] p-3 text-[13px] text-[#a35200]">
              Email sending is off. Add SMTP_HOST, SMTP_USER, SMTP_PASS and SMTP_FROM to your stack to send. You can
              still collect subscribers and export them.
            </p>
          )}
          <CampaignComposer />
        </div>

        <div className="rounded-[22px] bg-white p-6">
          <h2 className="text-[17px] font-semibold">Sent</h2>
          {history.length === 0 ? (
            <p className="mt-2 text-[14px] text-mute">No newsletters sent yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-[#e8e8ed] text-[14px]">
              {history.map((c) => (
                <li key={c.id} className="flex justify-between gap-4 py-3">
                  <span className="font-semibold">{c.subject}</span>
                  <span className="whitespace-nowrap text-mute">
                    {c.recipients} · {formatDate(c.sentAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="rounded-[22px] bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold">Subscribers</h2>
          <a href="/api/admin/subscribers" className="link text-[14px]">
            Export CSV ↓
          </a>
        </div>
        <ul className="mt-3 divide-y divide-[#e8e8ed] text-[14px]">
          {list.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5">
              <span className={`h-2 w-2 ${s.status === "subscribed" ? "bg-[#34c759]" : "bg-line"}`} title={s.status} />
              <span className="min-w-0 flex-1 truncate">{s.email}</span>
              <span className="text-[12px] text-faint">{s.source}</span>
              <form action={removeSubscriber}>
                <input type="hidden" name="id" value={s.id} />
                <button className="text-faint hover:text-[#e30000]" aria-label={`Remove ${s.email}`}>
                  ✕
                </button>
              </form>
            </li>
          ))}
          {list.length === 0 && <li className="py-6 text-center text-mute">No subscribers yet.</li>}
        </ul>
      </div>
    </div>
  );
}
