import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, Info, Package, ShieldCheck, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import { availabilityOf, effectivePrice, formatDate, parseSpecs } from "@/lib/format";
import { cardInclude, toCards } from "@/lib/catalog";
import { getCurrentUser } from "@/lib/auth";
import { Gallery } from "@/components/product/Gallery";
import { BuyBox } from "@/components/product/BuyBox";
import { ReviewForm } from "@/components/product/ReviewForm";
import { Price, Stars, StockBadge } from "@/components/shop/ProductBits";
import { ProductCard } from "@/components/shop/ProductCard";

type Props = { params: Promise<{ slug: string }> };

async function load(slug: string) {
  return prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      category: true,
      images: { orderBy: { sortOrder: "asc" } },
      reviews: { where: { approved: true }, include: { user: { select: { name: true } } }, orderBy: { createdAt: "desc" } },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) return {};
  return {
    title: `${p.name} – Price in Kenya`,
    description: `${p.shortDescription} Buy ${p.name} at BRIEVEWAYS HARDWARE, Joska, Nairobi. KES ${effectivePrice(p).toLocaleString()} per ${p.unit}.`,
    alternates: { canonical: `/products/${p.slug}` },
    openGraph: { title: p.name, description: p.shortDescription, images: p.images.slice(0, 1).map((i) => i.url) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const p = await load(slug);
  if (!p) notFound();
  const [user, relatedRows] = await Promise.all([
    getCurrentUser(),
    prisma.product.findMany({ where: { categoryId: p.categoryId, id: { not: p.id }, isActive: true }, include: cardInclude, orderBy: [{ isFeatured: "desc" }, { stock: "desc" }], take: 4 }),
  ]);
  const related = await toCards(relatedRows);
  const specs = parseSpecs(p.specs);
  const availability = availabilityOf(p);
  const avg = p.reviews.length ? p.reviews.reduce((s, r) => s + r.rating, 0) / p.reviews.length : 0;
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    description: p.description,
    category: p.category.name,
    image: p.images.map((i) => `${base}${i.url}`),
    offers: {
      "@type": "Offer",
      priceCurrency: "KES",
      price: effectivePrice(p),
      availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: `${base}/products/${p.slug}`,
      seller: { "@type": "Organization", name: "BRIEVEWAYS HARDWARE" },
    },
    ...(p.reviews.length ? { aggregateRating: { "@type": "AggregateRating", ratingValue: avg.toFixed(1), reviewCount: p.reviews.length } } : {}),
  };

  return (
    <div className="container-x py-8 lg:py-12">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <nav className="text-xs text-steel" aria-label="Breadcrumb">
        <Link href="/" className="hover:text-brand">Home</Link> / <Link href="/shop" className="hover:text-brand">Shop</Link> /{" "}
        <Link href={`/categories/${p.category.slug}`} className="hover:text-brand">{p.category.name}</Link> / <span className="text-char">{p.name}</span>
      </nav>

      <div className="mt-6 grid gap-10 lg:grid-cols-2 lg:gap-14">
        <div>
          <Gallery images={p.images.map((i) => ({ url: i.url, alt: i.alt }))} name={p.name} />
          {p.isDemo && (
            <p className="mt-3 flex items-start gap-2 text-xs text-steel">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Illustrative image. Demo inventory — price and stock are indicative until confirmed by the store.
            </p>
          )}
        </div>
        <div>
          <Link href={`/categories/${p.category.slug}`} className="eyebrow hover:underline">{p.category.name}</Link>
          <h1 className="mt-2 font-display text-3xl font-bold uppercase leading-tight sm:text-4xl">{p.name}</h1>
          <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-steel">
            <span>SKU: {p.sku}</span>
            {p.reviews.length > 0 && (
              <a href="#reviews" className="flex items-center gap-1 hover:text-brand">
                <Stars rating={avg} /> {avg.toFixed(1)} ({p.reviews.length} review{p.reviews.length > 1 ? "s" : ""})
              </a>
            )}
          </div>
          <div className="mt-6">
            <Price price={p.price} discountPrice={p.discountPrice} size="lg" />
            <p className="mt-1 text-sm text-steel">Price per {p.unit} · VAT inclusive</p>
          </div>
          <div className="mt-4"><StockBadge availability={availability} stock={p.stock} /></div>
          <p className="mt-5 leading-relaxed text-char/80">{p.shortDescription}</p>
          <div className="mt-6 border-t border-char/10 pt-6">
            <BuyBox productId={p.id} name={p.name} stock={p.stock} />
          </div>
          <ul className="mt-6 grid gap-3 rounded-xl bg-sand p-4 text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand" /> Delivery or pickup</li>
            <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand" /> Secure M-PESA &amp; card</li>
            <li className="flex items-center gap-2"><Package className="h-4 w-4 text-brand" /> Track your order</li>
          </ul>
        </div>
      </div>

      <div className="mt-14 grid gap-10 lg:grid-cols-3">
        <section className="lg:col-span-2">
          <h2 className="font-display text-2xl font-bold uppercase">Description</h2>
          <p className="mt-3 whitespace-pre-line leading-relaxed text-char/80">{p.description}</p>
        </section>
        <section>
          <h2 className="font-display text-2xl font-bold uppercase">Specifications</h2>
          <dl className="mt-3 divide-y divide-char/10 overflow-hidden rounded-xl border border-char/10 text-sm">
            {Object.entries(specs).map(([k, v]) => (
              <div key={k} className="grid grid-cols-2 gap-3 px-4 py-2.5 odd:bg-sand">
                <dt className="text-steel">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
            <div className="grid grid-cols-2 gap-3 px-4 py-2.5">
              <dt className="text-steel">Sold per</dt>
              <dd className="font-medium">{p.unit}</dd>
            </div>
          </dl>
        </section>
      </div>

      <section id="reviews" className="mt-14 scroll-mt-24">
        <h2 className="font-display text-2xl font-bold uppercase">Customer reviews</h2>
        <div className="mt-4 grid gap-8 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {p.reviews.length === 0 ? (
              <p className="rounded-xl border border-dashed border-char/20 p-6 text-sm text-steel">No reviews yet. Bought this product? Be the first to share your experience.</p>
            ) : (
              p.reviews.map((r) => (
                <article key={r.id} className="rounded-xl border border-char/10 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Stars rating={r.rating} />
                    <span className="text-xs text-steel">{formatDate(r.createdAt)}</span>
                  </div>
                  <h3 className="mt-2 font-semibold">{r.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-char/80">{r.body}</p>
                  <p className="mt-2 flex items-center gap-2 text-xs text-steel">
                    {r.user.name.split(" ")[0]}
                    {r.verified && <span className="inline-flex items-center gap-1 text-ok"><BadgeCheck className="h-3.5 w-3.5" /> Verified purchase</span>}
                  </p>
                </article>
              ))
            )}
          </div>
          <div>
            {user ? (
              <ReviewForm productId={p.id} />
            ) : (
              <div className="rounded-xl border border-char/10 p-5 text-sm">
                <p className="font-semibold">Share your experience</p>
                <p className="mt-1 text-steel">Sign in to review this product.</p>
                <Link href={`/account/login?next=/products/${p.slug}%23reviews`} className="btn-dark mt-4">Sign in</Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {related.length > 0 && (
        <section className="mt-16">
          <h2 className="font-display text-2xl font-bold uppercase">Related products</h2>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {related.map((r) => <ProductCard key={r.id} p={r} />)}
          </div>
        </section>
      )}
    </div>
  );
}
