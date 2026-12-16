import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { availabilityOf } from "./format";
import type { CardProduct } from "@/components/shop/ProductCard";

export const cardInclude = {
  category: { select: { name: true, slug: true } },
  images: { orderBy: { sortOrder: "asc" }, take: 1 },
} satisfies Prisma.ProductInclude;

type CardRow = Prisma.ProductGetPayload<{ include: typeof cardInclude }>;

export async function ratingsFor(ids: string[]) {
  if (!ids.length) return new Map<string, { avg: number; count: number }>();
  const rows = await prisma.review.groupBy({
    by: ["productId"],
    where: { productId: { in: ids }, approved: true },
    _avg: { rating: true },
    _count: true,
  });
  return new Map(rows.map((r) => [r.productId, { avg: r._avg.rating ?? 0, count: r._count }]));
}

export async function toCards(rows: CardRow[]): Promise<CardProduct[]> {
  const ratings = await ratingsFor(rows.map((r) => r.id));
  return rows.map((p) => ({
    id: p.id,
    name: p.name,
    slug: p.slug,
    price: p.price,
    discountPrice: p.discountPrice,
    stock: p.stock,
    availability: availabilityOf(p),
    unit: p.unit,
    image: p.images[0]?.url ?? null,
    category: p.category,
    rating: ratings.get(p.id) ?? null,
  }));
}

export async function getCategoriesWithCounts() {
  return prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
}

/** Best sellers by units ordered (non-cancelled); falls back to featured products when there are no sales yet. */
export async function getBestSellers(take = 8): Promise<CardProduct[]> {
  const sales = await prisma.orderItem.groupBy({
    by: ["productId"],
    where: { productId: { not: null }, order: { status: { not: "CANCELLED" } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take,
  });
  const ids = sales.map((s) => s.productId!).filter(Boolean);
  const sold = ids.length
    ? await prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, include: cardInclude })
    : [];
  sold.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
  if (sold.length < take) {
    const extra = await prisma.product.findMany({
      where: { isActive: true, id: { notIn: sold.map((s) => s.id) } },
      include: cardInclude,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      take: take - sold.length,
    });
    sold.push(...extra);
  }
  return toCards(sold);
}
