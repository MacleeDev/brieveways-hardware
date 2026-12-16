import { prisma } from "@/lib/db";
import { PageHeader } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  const categories = await prisma.category.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageHeader title="Add product" />
      <ProductForm
        categories={categories}
        initial={{ name: "", sku: "", categoryId: "", description: "", shortDescription: "", price: "", discountPrice: "", stock: 0, lowStockThreshold: 10, unit: "piece", specs: [{ k: "", v: "" }], tags: "", images: [], isActive: true, isFeatured: false, isDemo: false }}
      />
    </>
  );
}
