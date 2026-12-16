import Image from "next/image";
import Link from "next/link";
import type { Availability } from "@/lib/format";
import { AddToCartButton } from "./AddToCartButton";
import { Price, Stars, StockBadge } from "./ProductBits";

export type CardProduct = {
  id: string;
  name: string;
  slug: string;
  price: number;
  discountPrice: number | null;
  stock: number;
  availability: Availability;
  unit: string;
  image: string | null;
  category: { name: string; slug: string };
  rating?: { avg: number; count: number } | null;
};

export function ProductCard({ p, priority = false }: { p: CardProduct; priority?: boolean }) {
  const out = p.availability === "OUT_OF_STOCK";
  return (
    <article className="group flex flex-col overflow-hidden rounded-xl border border-char/10 bg-white transition-shadow duration-200 hover:shadow-card">
      <Link href={`/products/${p.slug}`} className="relative block aspect-square overflow-hidden bg-sand">
        {p.image && (
          <Image
            src={p.image}
            alt={p.name}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            priority={priority}
            unoptimized={p.image.endsWith(".svg")}
          />
        )}
        {p.discountPrice != null && p.discountPrice < p.price && (
          <span className="absolute left-3 top-3 rounded bg-brand px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-white">Offer</span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-2 p-3 sm:p-4">
        <Link href={`/categories/${p.category.slug}`} className="text-[11px] font-semibold uppercase tracking-wider text-steel hover:text-brand">
          {p.category.name}
        </Link>
        <h3 className="line-clamp-2 min-h-[2.5rem] text-sm font-semibold leading-snug text-ink sm:text-[15px]">
          <Link href={`/products/${p.slug}`} className="hover:text-brand">
            {p.name}
          </Link>
        </h3>
        {p.rating && p.rating.count > 0 && <Stars rating={p.rating.avg} count={p.rating.count} />}
        <div className="mt-auto space-y-2 pt-1">
          <Price price={p.price} discountPrice={p.discountPrice} />
          <p className="text-xs text-steel">per {p.unit}</p>
          <StockBadge availability={p.availability} stock={p.stock} />
          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <AddToCartButton productId={p.id} name={p.name} disabled={out} className="btn-primary btn-sm" label="Add" />
            <Link href={`/products/${p.slug}`} className="btn-outline btn-sm">
              Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
