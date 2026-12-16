import { Star } from "lucide-react";
import { AVAILABILITY_LABEL, formatKES, type Availability } from "@/lib/format";

export function Price({ price, discountPrice, size = "md" }: { price: number; discountPrice: number | null; size?: "md" | "lg" }) {
  const onSale = discountPrice != null && discountPrice < price;
  const cur = onSale ? discountPrice! : price;
  return (
    <div className="flex flex-wrap items-baseline gap-x-2">
      <span className={`font-display font-bold text-ink ${size === "lg" ? "text-4xl" : "text-xl"}`}>{formatKES(cur)}</span>
      {onSale && (
        <>
          <span className={`text-steel line-through ${size === "lg" ? "text-lg" : "text-sm"}`}>{formatKES(price)}</span>
          <span className="badge bg-brand-light text-brand-dark">-{Math.round(((price - cur) / price) * 100)}%</span>
        </>
      )}
    </div>
  );
}

export function StockBadge({ availability, stock }: { availability: Availability; stock?: number }) {
  const cls =
    availability === "IN_STOCK"
      ? "bg-emerald-50 text-ok"
      : availability === "LOW_STOCK"
        ? "bg-amber-50 text-warn"
        : "bg-red-50 text-bad";
  return (
    <span className={`badge ${cls}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {AVAILABILITY_LABEL[availability]}
      {availability === "LOW_STOCK" && stock != null ? ` – ${stock} left` : ""}
    </span>
  );
}

export function Stars({ rating, count, size = 14 }: { rating: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1" aria-label={`${rating.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} width={size} height={size} className={i <= Math.round(rating) ? "fill-brand text-brand" : "fill-mist text-mist"} />
      ))}
      {count != null && <span className="ml-1 text-xs text-steel">({count})</span>}
    </span>
  );
}
