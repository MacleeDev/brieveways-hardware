import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { formatDate, formatKES } from "@/lib/format";
import { ORDER_STATUS_LABEL, PAYMENT_STATUS_LABEL, type OrderStatus } from "@/lib/constants";

export const metadata: Metadata = { title: "My Orders", robots: { index: false } };

export default async function OrdersPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/account/login?next=/account/orders");
  const orders = await prisma.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { _count: { select: { items: true } } } });
  return (
    <div className="container-x py-10">
      <nav className="text-xs text-steel"><Link href="/account" className="hover:text-brand">My account</Link> / Orders</nav>
      <h1 className="section-title mt-2">Order history</h1>
      {orders.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-char/20 p-12 text-center">
          <p className="text-steel">You haven&apos;t placed any orders yet.</p>
          <Link href="/shop" className="btn-primary mt-4">Shop now</Link>
        </div>
      ) : (
        <div className="card mt-8 overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-sand text-left text-xs uppercase tracking-wider text-steel">
              <tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Items</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3 text-right">Total</th></tr>
            </thead>
            <tbody className="divide-y divide-char/10">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-sand/50">
                  <td className="px-5 py-3"><Link href={`/account/orders/${o.orderNumber}`} className="font-semibold text-brand-dark hover:underline">{o.orderNumber}</Link></td>
                  <td className="px-5 py-3">{formatDate(o.createdAt)}</td>
                  <td className="px-5 py-3">{o._count.items}</td>
                  <td className="px-5 py-3">{ORDER_STATUS_LABEL[o.status as OrderStatus]}</td>
                  <td className="px-5 py-3">{PAYMENT_STATUS_LABEL[o.paymentStatus]}</td>
                  <td className="px-5 py-3 text-right font-semibold">{formatKES(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
