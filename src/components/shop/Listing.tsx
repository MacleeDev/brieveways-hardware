import Link from "next/link";
import { Info, Sparkles } from "lucide-react";
import { prisma } from "@/lib/db";
import { searchProducts, type SortKey } from "@/lib/search/engine";
import { getCategoriesWithCounts, ratingsFor } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { Filters, SortSelect } from "./Filters";

const PER_PAGE = 24;

export type ListingParams = { q?: string; category?: string; min?: string; max?: string; sort?: string; stock?: string; page?: string };

export async function Listing({ params, fixedCategory, basePath }: { params: ListingParams; fixedCategory?: string; basePath: string }) {
  const sortKeys: SortKey[] = ["relevance", "price_asc", "price_desc", "newest", "name"];
  const sort = sortKeys.includes(params.sort as SortKey) ? (params.sort as SortKey) : undefined;
  const q = (params.q ?? "").slice(0, 200);
  const category = fixedCategory ?? params.category;
  const min = params.min ? Number(params.min) : undefined;
  const max = params.max ? Number(params.max) : undefined;

  const [result, cats, demoCount] = await Promise.all([
    searchProducts({ query: q, category, minPrice: Number.isFinite(min) ? min : undefined, maxPrice: Number.isFinite(max) ? max : undefined, inStockOnly: params.stock === "in", sort }),
    getCategoriesWithCounts(),
    prisma.product.count({ where: { isDemo: true, isActive: true } }),
  ]);
  let products = result.products;
  if (params.stock === "out") products = products.filter((p) => p.stock <= 0);
  if (!q && !sort) products = [...products].sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.name.localeCompare(b.name));

  if (q.trim().length >= 3) {
    await prisma.searchLog.create({ data: { query: q.trim(), source: "SHOP", resultsCount: products.length, detectedCategory: result.interpretation.category?.name } });
  }

  const page = Math.max(1, Number(params.page) || 1);
  const pages = Math.max(1, Math.ceil(products.length / PER_PAGE));
  const slice = products.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const ratings = await ratingsFor(slice.map((p) => p.id));
  const categories = cats.map((c) => ({ name: c.name, slug: c.slug, count: c._count.products }));
  const i = result.interpretation;

  const pageHref = (n: number) => {
    const sp = new URLSearchParams(Object.entries(params).filter(([, v]) => v) as [string, string][]);
    sp.set("page", String(n));
    return `${basePath}?${sp.toString()}`;
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <Filters categories={categories} fixedCategory={fixedCategory} />
      <div>
        {q && (
          <div className="mb-5 rounded-xl border border-brand/20 bg-brand-light/30 p-4 text-sm">
            <p className="flex items-center gap-2 font-semibold text-ink">
              <Sparkles className="h-4 w-4 text-brand" /> {products.length} result{products.length === 1 ? "" : "s"} for “{q}”
            </p>
            {(i.corrections.length > 0 || i.summary) && (
              <p className="mt-1 text-char/70">
                {i.corrections.length > 0 && <>Showing results for <b>{i.corrections.map((c) => c.to).join(", ")}</b>. </>}
                {i.summary && <>We understood: {i.summary}.</>}
              </p>
            )}
            {i.category && !fixedCategory && params.category !== i.category.slug && (
              <Link href={`/categories/${i.category.slug}`} className="mt-1 inline-block font-semibold text-brand-dark hover:underline">
                Browse all {i.category.name} →
              </Link>
            )}
          </div>
        )}
        <div className="mb-5 flex items-center justify-between gap-3">
          <p className="text-sm text-steel">
            {products.length === 0 ? "No products" : `Showing ${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, products.length)} of ${products.length}`}
          </p>
          <SortSelect />
        </div>

        {slice.length === 0 ? (
          <div className="rounded-xl border border-dashed border-char/20 p-12 text-center">
            <p className="font-display text-2xl font-bold uppercase">No products found</p>
            <p className="mt-2 text-steel">Try a different search, widen your price range, or ask our AI assistant (bottom-right) for help.</p>
            <Link href="/shop" className="btn-primary mt-6">View all products</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
            {slice.map((p, idx) => (
              <ProductCard key={p.id} priority={idx < 4} p={{ ...p, rating: ratings.get(p.id) ?? null }} />
            ))}
          </div>
        )}

        {pages > 1 && (
          <nav className="mt-10 flex justify-center gap-1" aria-label="Pagination">
            {Array.from({ length: pages }, (_, n) => n + 1).map((n) => (
              <Link
                key={n}
                href={pageHref(n)}
                aria-current={n === page ? "page" : undefined}
                className={`flex h-10 min-w-10 items-center justify-center rounded-md px-3 text-sm font-semibold ${n === page ? "bg-ink text-white" : "border border-char/15 hover:border-char"}`}
              >
                {n}
              </Link>
            ))}
          </nav>
        )}
        {demoCount > 0 && <p className="mt-10 flex items-start gap-2 text-xs text-steel">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Demo inventory: prices and stock levels are indicative until confirmed by BRIEVEWAYS HARDWARE. Product images are illustrations.
        </p>}
      </div>
    </div>
  );
}
