import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate, formatKES } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, type OrderStatus, type PaymentMethod } from "@/lib/constants";
import { Card, PageHeader, PayBadge, StatusBadge } from "@/components/admin/ui";
import { OrderActions } from "@/components/admin/OrderActions";

export const metadata = { title: "Order" };

export default async function AdminOrder({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const o = await prisma.order.findUnique({
    where: { id },
    include: { items: { include: { product: { select: { slug: true, id: true } } } }, payments: { orderBy: { createdAt: "desc" } }, history: { orderBy: { createdAt: "desc" } }, user: { select: { id: true, email: true } } },
  });
  if (!o) notFound();
  return (
    <>
      <PageHeader
        title={o.orderNumber}
        subtitle={`Placed ${formatDate(o.createdAt, true)} · ${PAYMENT_METHOD_LABEL[o.paymentMethod as PaymentMethod]} · ${o.fulfilment === "PICKUP" ? "Store pickup" : "Delivery"}`}
        actions={<><StatusBadge status={o.status} /><PayBadge status={o.paymentStatus} demo={o.payments.some((p) => p.isDemo && p.status === "SUCCESS")} /></>}
      />
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Items">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-steel"><tr><th className="px-5 py-2">Product</th><th className="px-5 py-2 text-right">Unit price</th><th className="px-5 py-2 text-right">Qty</th><th className="px-5 py-2 text-right">Line total</th></tr></thead>
              <tbody className="divide-y divide-char/5">
                {o.items.map((i) => (
                  <tr key={i.id}>
                    <td className="px-5 py-2.5">{i.product ? <Link href={`/admin/products/${i.product.id}`} className="hover:text-brand">{i.productName}</Link> : i.productName}<span className="block font-mono text-xs text-steel">{i.sku}</span></td>
                    <td className="px-5 py-2.5 text-right tabular-nums">{formatKES(i.unitPrice)}</td>
                    <td className="px-5 py-2.5 text-right">{i.quantity}</td>
                    <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatKES(i.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-sand text-sm">
                <tr><td colSpan={3} className="px-5 py-1.5 text-right">Subtotal</td><td className="px-5 py-1.5 text-right tabular-nums">{formatKES(o.subtotal)}</td></tr>
                <tr><td colSpan={3} className="px-5 py-1.5 text-right">Delivery</td><td className="px-5 py-1.5 text-right tabular-nums">{formatKES(o.deliveryFee)}</td></tr>
                <tr><td colSpan={3} className="px-5 py-2 text-right font-bold">Total</td><td className="px-5 py-2 text-right font-bold tabular-nums">{formatKES(o.total)}</td></tr>
              </tfoot>
            </table>
          </Card>
          <Card title="Payments">
            {o.payments.length === 0 ? <p className="p-5 text-sm text-steel">No payment attempts yet.</p> : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-sm">
                  <thead className="text-left text-xs uppercase text-steel"><tr><th className="px-5 py-2">Date</th><th className="px-5 py-2">Method</th><th className="px-5 py-2">Provider</th><th className="px-5 py-2">Status</th><th className="px-5 py-2">Receipt / ref</th><th className="px-5 py-2 text-right">Amount</th></tr></thead>
                  <tbody className="divide-y divide-char/5">
                    {o.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-5 py-2 whitespace-nowrap">{formatDate(p.createdAt, true)}</td>
                        <td className="px-5 py-2">{p.method}{p.phone ? <span className="block text-xs text-steel">+{p.phone}</span> : null}</td>
                        <td className="px-5 py-2">{p.provider}{p.isDemo && <span className="ml-1 badge bg-amber-100 text-amber-800">SANDBOX</span>}</td>
                        <td className="px-5 py-2">{p.status}<span className="block max-w-[14rem] truncate text-xs text-steel" title={p.resultDesc ?? ""}>{p.resultDesc}</span></td>
                        <td className="px-5 py-2 font-mono text-xs">{p.receiptNumber ?? p.reference ?? p.checkoutRequestId ?? "—"}</td>
                        <td className="px-5 py-2 text-right tabular-nums">{formatKES(p.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
          <Card title="Timeline">
            <ul className="space-y-3 p-5">
              {o.history.map((h) => (
                <li key={h.id} className="border-l-2 border-brand/40 pl-3 text-sm">
                  <p className="font-semibold">{ORDER_STATUS_LABEL[h.status as OrderStatus] ?? h.status}</p>
                  <p className="text-char/70">{h.note}</p>
                  <p className="text-xs text-steel">{formatDate(h.createdAt, true)} · {h.actor}</p>
                </li>
              ))}
            </ul>
          </Card>
        </div>
        <div className="space-y-6">
          <Card title="Update order">
            <OrderActions id={o.id} status={o.status} paymentStatus={o.paymentStatus} paymentMethod={o.paymentMethod} deliveryFee={o.deliveryFee} canVerify={o.payments.some((p) => p.status === "PENDING" && !p.isDemo)} />
          </Card>
          <Card title="Customer">
            <dl className="space-y-2 p-5 text-sm">
              <div><dt className="text-steel">Name</dt><dd>{o.customerName}</dd></div>
              <div><dt className="text-steel">Phone</dt><dd><a href={`tel:+${o.phone}`} className="hover:text-brand">+{o.phone}</a></dd></div>
              <div><dt className="text-steel">Email</dt><dd className="break-all">{o.email}</dd></div>
              <div><dt className="text-steel">Account</dt><dd>{o.user ? <Link href={`/admin/customers/${o.user.id}`} className="text-brand-dark hover:underline">View customer</Link> : "Guest checkout"}</dd></div>
              <div><dt className="text-steel">{o.fulfilment === "PICKUP" ? "Collection" : "Delivery to"}</dt><dd>{o.deliveryLocation}<br />{o.deliveryAddress}</dd></div>
              {o.notes && <div><dt className="text-steel">Customer instructions</dt><dd className="rounded bg-sand p-2">{o.notes}</dd></div>}
            </dl>
          </Card>
        </div>
      </div>
    </>
  );
}
