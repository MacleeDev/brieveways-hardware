import { prisma } from "@/lib/db";
import { formatKES } from "@/lib/format";
import { bucketDaily, bucketMonthly, bucketWeekly, paidOrders } from "@/lib/admin-stats";
import { ORDER_STATUS_LABEL, PAYMENT_METHOD_LABEL } from "@/lib/constants";
import { Card, PageHeader, StatTile } from "@/components/admin/ui";
import { BarList, ColumnChart } from "@/components/admin/Charts";

export const metadata = { title: "Sales analytics" };

export default async function Analytics() {
  const all = await paidOrders(new Date(Date.now() - 366 * 864e5));
  const real = all.filter((o) => !o.isDemo);
  const demo = all.filter((o) => o.isDemo);
  const realIds = real.map((o) => o.id);
  const [items, byStatus, byMethod, totalOrders] = await Promise.all([
    prisma.orderItem.groupBy({ by: ["productName"], where: { orderId: { in: realIds } }, _sum: { quantity: true, lineTotal: true }, orderBy: { _sum: { lineTotal: "desc" } }, take: 10 }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.order.groupBy({ by: ["paymentMethod"], _count: { _all: true } }),
    prisma.order.count(),
  ]);
  const revenue = real.reduce((s, o) => s + o.total, 0);
  const d30 = real.filter((o) => o.createdAt.getTime() > Date.now() - 30 * 864e5);

  return (
    <>
      <PageHeader title="Sales analytics" subtitle="Revenue counts paid, non-cancelled orders. Sandbox (demo) payments are excluded and shown separately." />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Revenue (12 months)" value={formatKES(revenue)} tone="brand" />
        <StatTile label="Revenue (30 days)" value={formatKES(d30.reduce((s, o) => s + o.total, 0))} hint={`${d30.length} paid orders`} />
        <StatTile label="Average order value" value={real.length ? formatKES(Math.round(revenue / real.length)) : "—"} />
        <StatTile label="Sandbox payments" value={formatKES(demo.reduce((s, o) => s + o.total, 0))} hint={`${demo.length} demo orders · not revenue`} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <Card title="Daily revenue · last 30 days"><div className="p-5"><ColumnChart data={bucketDaily(real, 30)} valueLabel="Revenue (KES)" format="kes" /></div></Card>
        <Card title="Weekly revenue · last 12 weeks"><div className="p-5"><ColumnChart data={bucketWeekly(real, 12)} valueLabel="Revenue (KES)" format="kes" /></div></Card>
        <Card title="Monthly revenue · last 12 months"><div className="p-5"><ColumnChart data={bucketMonthly(real, 12)} valueLabel="Revenue (KES)" format="kes" /></div></Card>
        <Card title="Best-selling products (by revenue)"><div className="p-5"><BarList data={items.map((i) => ({ label: i.productName, value: i._sum.lineTotal ?? 0, sub: `${i._sum.quantity ?? 0} sold` }))} valueLabel="Revenue" format="kes" /></div></Card>
        <Card title={`Orders by status · ${totalOrders} total`}>
          <div className="p-5"><BarList data={byStatus.map((s) => ({ label: ORDER_STATUS_LABEL[s.status as keyof typeof ORDER_STATUS_LABEL] ?? s.status, value: s._count._all }))} valueLabel="Orders" /></div>
        </Card>
        <Card title="Orders by payment method">
          <div className="p-5"><BarList data={byMethod.map((s) => ({ label: PAYMENT_METHOD_LABEL[s.paymentMethod as keyof typeof PAYMENT_METHOD_LABEL] ?? s.paymentMethod, value: s._count._all }))} valueLabel="Orders" /></div>
        </Card>
      </div>
    </>
  );
}
