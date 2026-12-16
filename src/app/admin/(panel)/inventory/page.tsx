import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { prisma } from "@/lib/db";
import { availabilityOf, formatDate } from "@/lib/format";
import { Card, PageHeader, StatTile } from "@/components/admin/ui";
import { StockBadge } from "@/components/shop/ProductBits";
import { StockAdjust } from "@/components/admin/StockAdjust";

export const metadata = { title: "Inventory" };

export default async function Inventory({ searchParams }: { searchParams: Promise<{ filter?: string; q?: string }> }) {
  const sp = await searchParams;
  const all = await prisma.product.findMany({ where: { isActive: true, ...(sp.q ? { OR: [{ name: { contains: sp.q } }, { sku: { contains: sp.q.toUpperCase() } }] } : {}) }, include: { category: { select: { name: true } } }, orderBy: [{ stock: "asc" }] });
  const low = all.filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold);
  const out = all.filter((p) => p.stock <= 0);
  const list = sp.filter === "low" ? low : sp.filter === "out" ? out : all;
  const txns = await prisma.inventoryTransaction.findMany({ orderBy: { createdAt: "desc" }, take: 15, include: { product: { select: { name: true } } } });
  return (
    <>
      <PageHeader title="Inventory" subtitle="Stock is reserved automatically when orders are placed and returned when orders are cancelled." />
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Active products" value={all.length} />
        <StatTile label="Units in stock" value={all.reduce((s, p) => s + p.stock, 0).toLocaleString()} />
        <StatTile label="Low stock" value={low.length} icon={AlertTriangle} tone={low.length ? "warn" : "default"} />
        <StatTile label="Out of stock" value={out.length} icon={AlertTriangle} tone={out.length ? "warn" : "default"} />
      </div>
      {(low.length > 0 || out.length > 0) && (
        <div className="mb-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {out.length} product(s) are out of stock and {low.length} are running low. Restock them below.
        </div>
      )}
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={sp.q} placeholder="Search…" className="input max-w-xs" aria-label="Search" />
        <select name="filter" defaultValue={sp.filter ?? ""} className="input w-auto" aria-label="Filter"><option value="">All</option><option value="low">Low stock</option><option value="out">Out of stock</option></select>
        <button className="btn-dark btn-sm">Filter</button>
      </form>
      <div className="grid gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wider text-steel"><tr><th className="px-4 py-3">Product</th><th className="px-4 py-3 text-right">Stock</th><th className="px-4 py-3 text-right">Alert at</th><th className="px-4 py-3">Status</th><th className="px-4 py-3 text-right">Update</th></tr></thead>
              <tbody className="divide-y divide-char/5">
                {list.map((p) => (
                  <tr key={p.id}>
                    <td className="px-4 py-2"><Link href={`/admin/products/${p.id}`} className="font-medium hover:text-brand">{p.name}</Link><span className="block text-xs text-steel">{p.sku} · {p.category.name}</span></td>
                    <td className="px-4 py-2 text-right font-semibold tabular-nums">{p.stock}</td>
                    <td className="px-4 py-2 text-right tabular-nums text-steel">{p.lowStockThreshold}</td>
                    <td className="px-4 py-2"><StockBadge availability={availabilityOf(p)} /></td>
                    <td className="px-4 py-2"><StockAdjust productId={p.id} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Recent stock movements">
          <ul className="divide-y divide-char/5 text-sm">
            {txns.map((t) => (
              <li key={t.id} className="px-5 py-2.5">
                <div className="flex justify-between gap-2"><span className="truncate">{t.product.name}</span><span className={`shrink-0 font-semibold tabular-nums ${t.change > 0 ? "text-ok" : "text-bad"}`}>{t.change > 0 ? "+" : ""}{t.change}</span></div>
                <p className="text-xs text-steel">{t.type.replace("_", " ").toLowerCase()} · {t.reason} · bal {t.balanceAfter} · {formatDate(t.createdAt, true)}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
