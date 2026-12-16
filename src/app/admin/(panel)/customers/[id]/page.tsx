import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { formatDate, formatKES } from "@/lib/format";
import { Card, PageHeader, PayBadge, StatTile, StatusBadge } from "@/components/admin/ui";

export const metadata = { title: "Customer" };

export default async function Customer({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const u = await prisma.user.findUnique({ where: { id }, include: { customer: true, addresses: true, orders: { orderBy: { createdAt: "desc" } } } });
  if (!u || u.role !== "CUSTOMER") notFound();
  const paid = u.orders.filter((o) => o.paymentStatus === "PAID" && o.status !== "CANCELLED");
  return (
    <>
      <PageHeader title={u.name} subtitle={`${u.email} · joined ${formatDate(u.createdAt)}`} />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Orders" value={u.orders.length} />
        <StatTile label="Paid spend" value={formatKES(paid.reduce((s, o) => s + o.total, 0))} />
        <StatTile label="Phone" value={u.customer?.phone ? `+${u.customer.phone}` : "—"} />
        <StatTile label="Saved addresses" value={u.addresses.length} />
      </div>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="Order history" className="xl:col-span-2">
          <table className="w-full text-sm">
            <tbody className="divide-y divide-char/5">
              {u.orders.length === 0 && <tr><td className="px-5 py-8 text-center text-steel">No orders yet.</td></tr>}
              {u.orders.map((o) => (
                <tr key={o.id}>
                  <td className="px-5 py-2.5"><Link href={`/admin/orders/${o.id}`} className="font-semibold text-brand-dark hover:underline">{o.orderNumber}</Link><span className="block text-xs text-steel">{formatDate(o.createdAt, true)}</span></td>
                  <td className="px-5 py-2.5"><StatusBadge status={o.status} /></td>
                  <td className="px-5 py-2.5"><PayBadge status={o.paymentStatus} /></td>
                  <td className="px-5 py-2.5 text-right font-semibold tabular-nums">{formatKES(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <Card title="Addresses">
          <ul className="space-y-3 p-5 text-sm">
            {u.addresses.length === 0 && <li className="text-steel">None saved.</li>}
            {u.addresses.map((a) => <li key={a.id}><p className="font-medium">{a.label}{a.isDefault && " (default)"}</p><p className="text-steel">{a.fullName}, +{a.phone}<br />{a.location}, {a.address}</p></li>)}
          </ul>
        </Card>
      </div>
    </>
  );
}
