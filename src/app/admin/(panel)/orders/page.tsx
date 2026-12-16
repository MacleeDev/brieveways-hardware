import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { formatDate, formatKES, normalizeKenyanPhone } from "@/lib/format";
import { ORDER_STATUSES, ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL, type PaymentMethod } from "@/lib/constants";
import { Card, PageHeader, PayBadge, StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Orders" };

type SP = { q?: string; status?: string; from?: string; to?: string; page?: string };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const phone = q ? normalizeKenyanPhone(q) : null;
  const where: Prisma.OrderWhereInput = {
    ...(sp.status ? { status: sp.status } : {}),
    ...(sp.from || sp.to ? { createdAt: { ...(sp.from ? { gte: new Date(sp.from) } : {}), ...(sp.to ? { lte: new Date(`${sp.to}T23:59:59`) } : {}) } } : {}),
    ...(q ? { OR: [{ orderNumber: { contains: q.toUpperCase() } }, { customerName: { contains: q } }, { email: { contains: q.toLowerCase() } }, ...(phone ? [{ phone }] : [])] } : {}),
  };
  const page = Math.max(1, Number(sp.page) || 1);
  const [orders, total, counts] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 30, take: 30, include: { _count: { select: { items: true } }, payments: { where: { status: "SUCCESS" }, select: { isDemo: true } } } }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["status"], _count: true }),
  ]);
  const countOf = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  const qs = (extra: Record<string, string>) => new URLSearchParams({ ...Object.fromEntries(Object.entries(sp).filter(([, v]) => v) as [string, string][]), ...extra }).toString();

  return (
    <>
      <PageHeader title="Orders" subtitle={`${total} order${total === 1 ? "" : "s"} match`} />
      <div className="mb-4 flex flex-wrap gap-2">
        <Link href="/admin/orders" className={`badge border px-3 py-1 ${!sp.status ? "border-ink bg-ink text-white" : "border-char/15 bg-white"}`}>All</Link>
        {ORDER_STATUSES.map((s) => (
          <Link key={s} href={`/admin/orders?${qs({ status: s, page: "1" })}`} className={`badge border px-3 py-1 ${sp.status === s ? "border-ink bg-ink text-white" : "border-char/15 bg-white"}`}>
            {ORDER_STATUS_LABEL[s]} <span className="opacity-60">{countOf(s)}</span>
          </Link>
        ))}
      </div>
      <form className="mb-4 flex flex-wrap items-end gap-2">
        {sp.status && <input type="hidden" name="status" value={sp.status} />}
        <div><label className="label text-xs" htmlFor="q">Search</label><input id="q" name="q" defaultValue={q} placeholder="Order no., name, phone, email" className="input w-64" /></div>
        <div><label className="label text-xs" htmlFor="from">From</label><input id="from" type="date" name="from" defaultValue={sp.from} className="input w-auto" /></div>
        <div><label className="label text-xs" htmlFor="to">To</label><input id="to" type="date" name="to" defaultValue={sp.to} className="input w-auto" /></div>
        <button className="btn-dark btn-sm h-[46px]">Apply</button>
        <Link href="/admin/orders" className="btn-outline btn-sm h-[46px]">Reset</Link>
      </form>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-steel"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Date</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Items</th><th className="px-5 py-3">Method</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Total</th></tr></thead>
            <tbody className="divide-y divide-char/5">
              {orders.length === 0 && <tr><td colSpan={8} className="px-5 py-10 text-center text-steel">No orders found.</td></tr>}
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-sand/60">
                  <td className="px-5 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-dark hover:underline">{o.orderNumber}</Link></td>
                  <td className="px-5 py-2.5 whitespace-nowrap">{formatDate(o.createdAt, true)}</td>
                  <td className="px-5 py-2.5">{o.customerName}<span className="block text-xs text-steel">+{o.phone}</span></td>
                  <td className="px-5 py-2.5">{o._count.items}</td>
                  <td className="px-5 py-2.5">{PAYMENT_METHOD_LABEL[o.paymentMethod as PaymentMethod]}</td>
                  <td className="px-5 py-2.5"><PayBadge status={o.paymentStatus} demo={o.payments.some((p) => p.isDemo)} /></td>
                  <td className="px-5 py-2.5"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatKES(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      {total > 30 && (
        <div className="mt-4 flex justify-between text-sm">
          {page > 1 ? <Link className="btn-outline btn-sm" href={`/admin/orders?${qs({ page: String(page - 1) })}`}>← Previous</Link> : <span />}
          {page * 30 < total && <Link className="btn-outline btn-sm" href={`/admin/orders?${qs({ page: String(page + 1) })}`}>Next →</Link>}
        </div>
      )}
    </>
  );
}
