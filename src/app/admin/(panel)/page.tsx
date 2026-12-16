import Link from "next/link";
import { AlertTriangle, CheckCircle2, Clock, Package, ShoppingBag, Users, Wallet } from "lucide-react";
import { prisma } from "@/lib/db";
import { formatDate, formatKES } from "@/lib/format";
import { bucketDaily, paidOrders } from "@/lib/admin-stats";
import { Card, PageHeader, PayBadge, StatTile, StatusBadge } from "@/components/admin/ui";
import { ColumnChart } from "@/components/admin/Charts";

export const metadata = { title: "Overview" };

export default async function AdminOverview() {
  const [paid, totalOrders, pending, completed, customers, products, lowStock, recent] = await Promise.all([
    paidOrders(),
    prisma.order.count(),
    prisma.order.count({ where: { status: { in: ["PENDING", "AWAITING_PAYMENT", "PAYMENT_CONFIRMED", "PROCESSING"] } } }),
    prisma.order.count({ where: { status: "DELIVERED" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.findMany({ where: { isActive: true, stock: { lte: prisma.product.fields.lowStockThreshold } }, orderBy: { stock: "asc" }, take: 8, include: { category: { select: { name: true } } } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8, include: { payments: { where: { status: "SUCCESS" }, select: { isDemo: true } } } }),
  ]);
  const real = paid.filter((o) => !o.isDemo);
  const demo = paid.filter((o) => o.isDemo);
  const revenue = real.reduce((s, o) => s + o.total, 0);
  const since14 = new Date(Date.now() - 14 * 864e5);

  return (
    <>
      <PageHeader title="Overview" subtitle={`Today is ${formatDate(new Date())}`} actions={<Link href="/admin/products/new" className="btn-primary btn-sm">Add product</Link>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Total revenue" value={formatKES(revenue)} hint={demo.length ? `Excludes ${demo.length} sandbox payment${demo.length > 1 ? "s" : ""} (${formatKES(demo.reduce((s, o) => s + o.total, 0))})` : "Verified payments only"} icon={Wallet} tone="brand" />
        <StatTile label="Total orders" value={totalOrders} icon={ShoppingBag} />
        <StatTile label="Pending orders" value={pending} hint="Pending → processing" icon={Clock} />
        <StatTile label="Completed orders" value={completed} hint="Delivered" icon={CheckCircle2} />
        <StatTile label="Customers" value={customers} icon={Users} />
        <StatTile label="Active products" value={products} icon={Package} />
        <StatTile label="Low-stock products" value={lowStock.length} hint="At or below threshold" icon={AlertTriangle} tone={lowStock.length ? "warn" : "default"} />
        <StatTile label="Paid orders" value={real.length} hint={demo.length ? `+ ${demo.length} sandbox` : undefined} icon={CheckCircle2} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        <Card title="Revenue – last 14 days" className="xl:col-span-2" actions={<Link href="/admin/analytics" className="text-xs font-semibold text-brand-dark">Full analytics →</Link>}>
          <div className="p-5"><ColumnChart data={bucketDaily(real.filter((o) => o.createdAt >= since14), 14)} valueLabel="Revenue (KES)" format="kes" /></div>
        </Card>
        <Card title="Low-stock alerts" actions={<Link href="/admin/inventory" className="text-xs font-semibold text-brand-dark">Inventory →</Link>}>
          {lowStock.length === 0 ? (
            <p className="p-5 text-sm text-steel">All products are above their low-stock threshold.</p>
          ) : (
            <ul className="divide-y divide-char/5">
              {lowStock.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-2.5 text-sm">
                  <Link href={`/admin/products/${p.id}`} className="min-w-0 truncate hover:text-brand">{p.name}</Link>
                  <span className={`badge shrink-0 ${p.stock === 0 ? "bg-red-50 text-bad" : "bg-amber-50 text-warn"}`}><AlertTriangle className="h-3 w-3" /> {p.stock === 0 ? "Out" : `${p.stock} left`}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card title="Recent orders" className="mt-6" actions={<Link href="/admin/orders" className="text-xs font-semibold text-brand-dark">All orders →</Link>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-steel"><tr><th className="px-5 py-2.5">Order</th><th className="px-5 py-2.5">Customer</th><th className="px-5 py-2.5">Date</th><th className="px-5 py-2.5">Status</th><th className="px-5 py-2.5">Payment</th><th className="px-5 py-2.5 text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-char/5">
              {recent.length === 0 && <tr><td colSpan={6} className="px-5 py-8 text-center text-steel">No orders yet.</td></tr>}
              {recent.map((o) => (
                <tr key={o.id} className="hover:bg-sand/60">
                  <td className="px-5 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-dark hover:underline">{o.orderNumber}</Link></td>
                  <td className="px-5 py-2.5">{o.customerName}</td>
                  <td className="px-5 py-2.5">{formatDate(o.createdAt, true)}</td>
                  <td className="px-5 py-2.5"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-2.5"><PayBadge status={o.paymentStatus} demo={o.payments.some((p) => p.isDemo)} /></td>
                  <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatKES(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
