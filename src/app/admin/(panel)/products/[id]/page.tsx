import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { parseSpecs } from "@/lib/format";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [p, categories] = await Promise.all([
    prisma.product.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  if (!p) notFound();
  return (
    <>
      <PageHeader title="Edit product" subtitle={p.name} actions={p.isActive ? <Link href={`/products/${p.slug}`} target="_blank" className="btn-outline btn-sm">View in store</Link> : undefined} />
      <ProductForm
        id={p.id}
        categories={categories}
        initial={{
          name: p.name, sku: p.sku, categoryId: p.categoryId, description: p.description, shortDescription: p.shortDescription,
          price: p.price, discountPrice: p.discountPrice ?? "", stock: p.stock, lowStockThreshold: p.lowStockThreshold, unit: p.unit,
          specs: Object.entries(parseSpecs(p.specs)).map(([k, v]) => ({ k, v })), tags: p.tags,
          images: p.images.map((i) => ({ url: i.url, alt: i.alt })), isActive: p.isActive, isFeatured: p.isFeatured, isDemo: p.isDemo,
        }}
      />
    </>
  );
}
