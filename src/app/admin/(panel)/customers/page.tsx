import Link from "next/link";
import { prisma } from "@/lib/db";
import { formatDate, formatKES } from "@/lib/format";
import { Card, PageHeader } from "@/components/admin/ui";

export const metadata = { title: "Customers" };

export default async function Customers({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const users = await prisma.user.findMany({
    where: { role: "CUSTOMER", ...(q ? { OR: [{ name: { contains: q } }, { email: { contains: q.toLowerCase() } }] } : {}) },
    include: { customer: true, orders: { select: { total: true, paymentStatus: true, status: true } } },
    orderBy: { createdAt: "desc" },
  });
  const guestCount = await prisma.order.count({ where: { userId: null } });
  return (
    <>
      <PageHeader title="Customers" subtitle={`${users.length} registered customers · ${guestCount} guest orders`} />
      <form className="mb-4 flex gap-2"><input name="q" defaultValue={q} placeholder="Search name or email…" className="input max-w-xs" aria-label="Search customers" /><button className="btn-dark btn-sm">Search</button></form>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-steel"><tr><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Phone</th><th className="px-5 py-3">Joined</th><th className="px-5 py-3 text-right">Orders</th><th className="px-5 py-3 text-right">Paid spend</th></tr></thead>
            <tbody className="divide-y divide-char/5">
              {users.length === 0 && <tr><td colSpan={5} className="px-5 py-10 text-center text-steel">No customers yet.</td></tr>}
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-sand/60">
                  <td className="px-5 py-2.5"><Link href={`/admin/customers/${u.id}`} className="font-medium text-brand-dark hover:underline">{u.name}</Link><span className="block text-xs text-steel">{u.email}</span></td>
                  <td className="px-5 py-2.5">{u.customer?.phone ? `+${u.customer.phone}` : "—"}</td>
                  <td className="px-5 py-2.5">{formatDate(u.createdAt)}</td>
                  <td className="px-5 py-2.5 text-right">{u.orders.length}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">{formatKES(u.orders.filter((o) => o.paymentStatus === "PAID" && o.status !== "CANCELLED").reduce((s, o) => s + o.total, 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
