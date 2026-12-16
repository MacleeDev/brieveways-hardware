import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { availabilityOf, effectivePrice, formatKES } from "@/lib/format";
import { Card, PageHeader } from "@/components/admin/ui";
import { StockBadge } from "@/components/shop/ProductBits";

export const metadata = { title: "Products" };

export default async function AdminProducts({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; saved?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const where: Prisma.ProductWhereInput = {
    ...(sp.category ? { categoryId: sp.category } : {}),
    ...(sp.status === "archived" ? { isActive: false } : sp.status === "all" ? {} : { isActive: true }),
    ...(q ? { OR: [{ name: { contains: q } }, { sku: { contains: q.toUpperCase() } }] } : {}),
  };
  const [products, categories] = await Promise.all([
    prisma.product.findMany({ where, include: { category: true, images: { take: 1, orderBy: { sortOrder: "asc" } } }, orderBy: { updatedAt: "desc" } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  return (
    <>
      <PageHeader title="Products" subtitle={`${products.length} product${products.length === 1 ? "" : "s"}`} actions={<Link href="/admin/products/new" className="btn-primary btn-sm"><Plus className="h-4 w-4" /> Add product</Link>} />
      {sp.saved && <p className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-ok">Product saved.</p>}
      <form className="mb-4 flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Search name or SKU…" className="input max-w-xs" aria-label="Search products" />
        <select name="category" defaultValue={sp.category ?? ""} className="input w-auto" aria-label="Category">
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select name="status" defaultValue={sp.status ?? ""} className="input w-auto" aria-label="Status">
          <option value="">Active</option><option value="archived">Archived</option><option value="all">All</option>
        </select>
        <button className="btn-dark btn-sm">Filter</button>
      </form>
      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[860px] text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-steel"><tr><th className="px-5 py-3">Product</th><th className="px-5 py-3">SKU</th><th className="px-5 py-3">Category</th><th className="px-5 py-3 text-right">Price</th><th className="px-5 py-3 text-right">Stock</th><th className="px-5 py-3">Status</th><th className="px-5 py-3" /></tr></thead>
            <tbody className="divide-y divide-char/5">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-sand/60">
                  <td className="px-5 py-2.5">
                    <div className="flex items-center gap-3">
                      <span className="relative h-10 w-10 shrink-0 overflow-hidden rounded bg-sand">{p.images[0] && <Image src={p.images[0].url} alt="" fill sizes="40px" unoptimized className="object-cover" />}</span>
                      <span className="min-w-0">
                        <span className="block max-w-xs truncate font-medium">{p.name}</span>
                        <span className="text-xs text-steel">{[p.isFeatured && "Featured", p.isDemo && "Demo price", !p.isActive && "Archived"].filter(Boolean).join(" · ")}</span>
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-2.5 font-mono text-xs">{p.sku}</td>
                  <td className="px-5 py-2.5">{p.category.name}</td>
                  <td className="px-5 py-2.5 text-right tabular-nums">
                    {formatKES(effectivePrice(p))}
                    {p.discountPrice != null && <span className="block text-xs text-steel line-through">{formatKES(p.price)}</span>}
                  </td>
                  <td className="px-5 py-2.5 text-right tabular-nums">{p.stock}</td>
                  <td className="px-5 py-2.5"><StockBadge availability={availabilityOf(p)} /></td>
                  <td className="px-5 py-2.5 text-right"><Link href={`/admin/products/${p.id}`} className="font-semibold text-brand-dark hover:underline">Edit</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
