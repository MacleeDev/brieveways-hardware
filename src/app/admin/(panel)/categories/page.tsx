import { getCategoriesWithCounts } from "@/lib/catalog";
import { PageHeader } from "@/components/admin/ui";
import { CategoryManager } from "@/components/admin/CategoryManager";

export const metadata = { title: "Categories" };

export default async function AdminCategories() {
  const cats = await getCategoriesWithCounts();
  return (
    <>
      <PageHeader title="Categories" subtitle="Organise products and teach smart search which words belong where." />
      <CategoryManager categories={cats.map((c) => ({ id: c.id, name: c.name, slug: c.slug, description: c.description, keywords: c.keywords, icon: c.icon, sortOrder: c.sortOrder, count: c._count.products }))} />
    </>
  );
}
