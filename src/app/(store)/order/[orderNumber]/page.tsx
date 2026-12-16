import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { canAccessOrder } from "@/lib/order-access";
import { formatDate, formatKES } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, PAYMENT_STATUS_LABEL, type PaymentMethod } from "@/lib/constants";
import { paymentMode } from "@/lib/payments";
import { PaymentPanel } from "@/components/checkout/PaymentPanel";
import { OrderTimeline } from "@/components/checkout/OrderTimeline";

export const metadata: Metadata = { title: "Your Order", robots: { index: false } };

type Props = { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ t?: string; new?: string }> };

export default async function OrderPage({ params, searchParams }: Props) {
  const { orderNumber } = await params;
  const { t, new: isNew } = await searchParams;
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: { items: true, history: { orderBy: { createdAt: "asc" } }, payments: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  if (!order || !(await canAccessOrder(order, t))) notFound();
  const lastPayment = order.payments[0];
  const needsPayment = order.paymentMethod !== "COD" && order.paymentStatus !== "PAID" && order.status !== "CANCELLED";

  return (
    <div className="container-x max-w-5xl py-10">
      {isNew && (
        <div className="mb-8 flex items-start gap-4 rounded-2xl bg-ink p-6 text-white">
          <CheckCircle2 className="h-8 w-8 shrink-0 text-brand" />
          <div>
            <h1 className="font-display text-3xl font-bold uppercase">Thank you, {order.customerName.split(" ")[0]}!</h1>
            <p className="mt-1 text-white/70">
              Your order has been received.{needsPayment ? " Complete payment below to confirm it." : " We'll contact you to arrange delivery or collection."}
            </p>
          </div>
        </div>
      )}
      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <section className="card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider text-steel">Order number</p>
                <p className="font-display text-3xl font-bold">{order.orderNumber}</p>
                <p className="text-sm text-steel">Placed {formatDate(order.createdAt, true)}</p>
              </div>
              <span className={`badge ${order.paymentStatus === "PAID" ? "bg-emerald-50 text-ok" : order.paymentStatus === "FAILED" ? "bg-red-50 text-bad" : "bg-amber-50 text-warn"}`}>
                Payment: {PAYMENT_STATUS_LABEL[order.paymentStatus]}
                {lastPayment?.isDemo && order.paymentStatus === "PAID" ? " (sandbox)" : ""}
              </span>
            </div>
            <div className="mt-6">
              <OrderTimeline status={order.status} fulfilment={order.fulfilment} paymentMethod={order.paymentMethod} history={order.history.map((h) => ({ status: h.status, note: h.note, at: h.createdAt }))} />
            </div>
          </section>

          <section className="card overflow-hidden">
            <h2 className="border-b border-char/10 px-6 py-4 font-display text-xl font-bold uppercase">Items ordered</h2>
            <ul className="divide-y divide-char/10">
              {order.items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 px-6 py-3 text-sm">
                  <span>
                    <span className="font-medium">{i.productName}</span>
                    <span className="block text-xs text-steel">{i.quantity} × {formatKES(i.unitPrice)} · SKU {i.sku}</span>
                  </span>
                  <span className="font-semibold">{formatKES(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-char/10 bg-sand px-6 py-4 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatKES(order.subtotal)}</dd></div>
              <div className="flex justify-between"><dt>Delivery</dt><dd>{order.deliveryFee ? formatKES(order.deliveryFee) : order.fulfilment === "PICKUP" ? "Free pickup" : "To be confirmed"}</dd></div>
              <div className="flex justify-between text-base font-bold"><dt>Total</dt><dd>{formatKES(order.total)}</dd></div>
            </dl>
          </section>
        </div>

        <aside className="space-y-6">
          {needsPayment && (
            <PaymentPanel
              orderNumber={order.orderNumber}
              token={t ?? ""}
              method={order.paymentMethod as "MPESA" | "CARD"}
              amount={order.total}
              defaultPhone={`0${order.phone.slice(3)}`}
              demo={paymentMode(order.paymentMethod as "MPESA" | "CARD") === "demo"}
              pendingPayment={lastPayment && lastPayment.status === "PENDING" ? { id: lastPayment.id, reference: lastPayment.reference, isDemo: lastPayment.isDemo } : null}
            />
          )}
          <section className="card p-5 text-sm">
            <h2 className="font-display text-lg font-bold uppercase">Details</h2>
            <dl className="mt-3 space-y-2">
              <div><dt className="text-steel">Customer</dt><dd>{order.customerName}</dd></div>
              <div><dt className="text-steel">Phone</dt><dd>+{order.phone}</dd></div>
              <div><dt className="text-steel">Email</dt><dd className="break-all">{order.email}</dd></div>
              <div><dt className="text-steel">{order.fulfilment === "PICKUP" ? "Collection" : "Delivery"}</dt><dd>{order.deliveryLocation}<br />{order.deliveryAddress}</dd></div>
              <div><dt className="text-steel">Payment method</dt><dd>{PAYMENT_METHOD_LABEL[order.paymentMethod as PaymentMethod]}</dd></div>
              {order.notes && <div><dt className="text-steel">Instructions</dt><dd>{order.notes}</dd></div>}
            </dl>
          </section>
          <p className="text-xs text-steel">
            Save your order number. You can track progress any time on the <Link href={`/track?order=${order.orderNumber}`} className="font-semibold text-brand-dark underline">Track Order</Link> page.
          </p>
        </aside>
      </div>
    </div>
  );
}
