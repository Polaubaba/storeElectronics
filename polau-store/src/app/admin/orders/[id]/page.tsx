import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, ORDER_STATUSES } from "@/db/schema";
import { getStoreConfig } from "@/lib/config";
import { formatDate, formatMoney, orderNumber, STATUS_LABEL } from "@/lib/format";
import { updateOrder } from "../../actions";
import { ProductImage } from "@/components/PixelArt";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function AdminOrder({ params, searchParams }: Props) {
  const id = Number((await params).id);
  const [o] = Number.isInteger(id) ? await db.select().from(orders).where(eq(orders.id, id)) : [];
  if (!o) notFound();
  const items = await db.select().from(orderItems).where(eq(orderItems.orderId, id));
  const { saved } = await searchParams;
  const c = getStoreConfig();
  const m = (v: number) => formatMoney(v, c.currencySymbol);

  return (
    <div>
      <Link href="/admin" className="link text-[14px]">
        ‹ All orders
      </Link>
      <div className="mt-3 flex flex-wrap items-baseline gap-4">
        <h2 className="font-pixel text-[22px]">{orderNumber(o.id)}</h2>
        <p className="text-mute">{formatDate(o.createdAt)}</p>
        {saved && <span className="animate-pop-in text-[14px] text-[#008009]">✓ Saved</span>}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="rounded-[22px] bg-white p-6">
          <table className="table-clean">
            <thead>
              <tr>
                <th>Item</th>
                <th>SKU</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Price</th>
                <th className="text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 rounded-lg bg-cloud">
                        <ProductImage image={i.image} alt="" className="h-full w-full" />
                      </div>
                      <div>
                        <p className="font-semibold">{i.productName}</p>
                        <p className="text-mute">{i.variantName}</p>
                      </div>
                    </div>
                  </td>
                  <td className="font-pixel text-[11px] text-mute">{i.sku}</td>
                  <td className="text-right">{i.quantity}</td>
                  <td className="text-right">{m(i.unitPrice)}</td>
                  <td className="text-right font-semibold">{m(i.unitPrice * i.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="mt-4 ml-auto max-w-[260px] space-y-1 text-[14px]">
            <div className="flex justify-between">
              <span className="text-mute">Subtotal</span>
              <span>{m(o.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-mute">Shipping</span>
              <span>{m(o.shipping)}</span>
            </div>
            <div className="flex justify-between pt-1 text-[17px] font-semibold">
              <span>Total (COD)</span>
              <span>{m(o.total)}</span>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <form action={updateOrder} className="space-y-4 rounded-[22px] bg-white p-6">
            <input type="hidden" name="id" value={o.id} />
            <div>
              <label className="label" htmlFor="status">
                Order status
              </label>
              <select id="status" name="status" defaultValue={o.status} className="field">
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-[12px] text-faint">Cancelling returns the items to stock.</p>
            </div>
            <div>
              <label className="label" htmlFor="paymentStatus">
                Payment
              </label>
              <select id="paymentStatus" name="paymentStatus" defaultValue={o.paymentStatus} className="field">
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div>
              <label className="label" htmlFor="adminNote">
                Private note
              </label>
              <textarea id="adminNote" name="adminNote" defaultValue={o.adminNote ?? ""} rows={3} className="field" />
            </div>
            <button className="btn-primary w-full">Save changes</button>
          </form>

          <div className="rounded-[22px] bg-white p-6 text-[14px] leading-relaxed">
            <h3 className="mb-2 text-[15px] font-semibold">Customer</h3>
            <p>{o.customerName}</p>
            <p>
              <a className="link" href={`tel:${o.phone}`}>
                {o.phone}
              </a>
            </p>
            <p>
              <a className="link" href={`mailto:${o.email}`}>
                {o.email}
              </a>
            </p>
            <h3 className="mt-4 mb-2 text-[15px] font-semibold">Ship to</h3>
            <p className="text-ink-2">
              {o.address}
              <br />
              {o.city} {o.postcode}
            </p>
            {o.note && (
              <>
                <h3 className="mt-4 mb-2 text-[15px] font-semibold">Customer note</h3>
                <p className="text-ink-2">{o.note}</p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
