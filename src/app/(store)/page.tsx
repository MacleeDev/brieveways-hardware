import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Bot, Clock4, Headphones, MessageSquareQuote, ShieldCheck, Smartphone, Tags, Truck } from "lucide-react";
import { prisma } from "@/lib/db";
import { getBestSellers, getCategoriesWithCounts } from "@/lib/catalog";
import { ProductCard } from "@/components/shop/ProductCard";
import { Stars } from "@/components/shop/ProductBits";
import { NewsletterForm } from "@/components/site/NewsletterForm";

export default async function HomePage() {
  const [categories, best, productCount, reviews] = await Promise.all([
    getCategoriesWithCounts(),
    getBestSellers(8),
    prisma.product.count({ where: { isActive: true } }),
    prisma.review.findMany({
      where: { approved: true, rating: { gte: 4 } },
      include: { user: { select: { name: true } }, product: { select: { name: true, slug: true } } },
      orderBy: { createdAt: "desc" },
      take: 3,
    }),
  ]);
  const heroTiles = ["power-tools", "roofing-materials", "plumbing-sanitary", "cement-building-materials"];

  return (
    <>
      {/* ───────── HERO ───────── */}
      <section className="relative overflow-hidden bg-ink text-white">
        <div className="bg-blueprint absolute inset-0" />
        <div className="absolute -right-40 -top-40 h-[520px] w-[520px] rounded-full bg-brand/20 blur-3xl" />
        <div className="container-x relative grid items-center gap-12 py-16 lg:grid-cols-2 lg:py-24">
          <div className="animate-fade-up">
            <p className="eyebrow flex items-center gap-2">
              <span className="h-px w-8 bg-brand" /> Hardware · Building Materials · Tools — Joska, Nairobi
            </p>
            <h1 className="mt-5 font-display text-5xl font-extrabold uppercase leading-[0.95] sm:text-6xl xl:text-7xl">
              Build Stronger.
              <br />
              Build Smarter.
              <br />
              <span className="text-brand">Build with Brieveways.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/70">
              Your trusted destination for quality hardware, construction materials and professional tools. Everything you need to build, repair and create.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/shop" className="btn-primary px-7 py-4 text-[15px]">
                Shop Now <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/categories" className="btn-ghost-light px-7 py-4 text-[15px]">
                Explore Products
              </Link>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-6">
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/50">Products</dt>
                <dd className="font-display text-3xl font-bold">{productCount}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/50">Categories</dt>
                <dd className="font-display text-3xl font-bold">{categories.length}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-white/50">Pay with</dt>
                <dd className="font-display text-3xl font-bold text-brand">M-PESA</dd>
              </div>
            </dl>
          </div>
          <div className="relative hidden lg:block">
            <div className="grid rotate-[-3deg] grid-cols-2 gap-4">
              {heroTiles.map((slug, i) => {
                const c = categories.find((x) => x.slug === slug);
                if (!c) return null;
                return (
                  <Link
                    key={slug}
                    href={`/categories/${slug}`}
                    className={`group relative overflow-hidden rounded-2xl border border-white/10 ${i % 2 ? "translate-y-10" : ""}`}
                  >
                    <Image src={`/images/categories/${slug}.svg`} alt={c.name} width={600} height={450} unoptimized priority className="transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink to-transparent p-4 font-display text-lg font-bold uppercase">{c.name}</span>
                  </Link>
                );
              })}
            </div>
            <div className="absolute -bottom-6 -left-6 rounded-xl bg-brand px-5 py-4 shadow-2xl">
              <p className="font-display text-2xl font-extrabold uppercase leading-none">Everything to build</p>
              <p className="text-sm text-white/80">from foundation to finish</p>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── TRUST STRIP ───────── */}
      <section className="border-b border-char/10 bg-sand">
        <div className="container-x grid grid-cols-2 gap-6 py-6 md:grid-cols-4">
          {[
            { icon: Smartphone, t: "M-PESA & card", d: "Secure checkout" },
            { icon: Truck, t: "Delivery or pickup", d: "Joska & surrounding areas" },
            { icon: BadgeCheck, t: "Quality products", d: "Trusted building supplies" },
            { icon: Bot, t: "AI shopping help", d: "Find the right item fast" },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-white text-brand shadow-sm">
                <Icon className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-ink">{t}</span>
                <span className="block text-xs text-steel">{d}</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* ───────── CATEGORIES ───────── */}
      <section className="container-x py-16 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow">Shop by category</p>
            <h2 className="section-title mt-2">Featured categories</h2>
          </div>
          <Link href="/categories" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-dark hover:underline">
            All categories <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-5">
          {categories.map((c) => (
            <Link key={c.id} href={`/categories/${c.slug}`} className="group overflow-hidden rounded-xl border border-char/10 bg-white transition-shadow hover:shadow-card">
              <div className="relative aspect-[4/3] overflow-hidden bg-char">
                <Image src={`/images/categories/${c.slug}.svg`} alt={c.name} fill sizes="(max-width: 768px) 50vw, 20vw" unoptimized className="object-cover transition-transform duration-500 group-hover:scale-105" />
              </div>
              <div className="flex items-center justify-between gap-2 p-3">
                <span>
                  <span className="block text-sm font-bold leading-tight text-ink group-hover:text-brand">{c.name}</span>
                  <span className="text-xs text-steel">{c._count.products} products</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-steel transition-transform group-hover:translate-x-1 group-hover:text-brand" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── BEST SELLERS ───────── */}
      <section className="bg-sand py-16 lg:py-20">
        <div className="container-x">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="eyebrow">Popular right now</p>
              <h2 className="section-title mt-2">Best-selling products</h2>
            </div>
            <Link href="/shop" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-dark hover:underline">
              Shop all products <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {best.map((p, i) => (
              <ProductCard key={p.id} p={p} priority={i < 4} />
            ))}
          </div>
        </div>
      </section>

      {/* ───────── PROMO BANNER ───────── */}
      <section className="relative overflow-hidden bg-brand">
        <div className="bg-blueprint absolute inset-0 opacity-60" />
        <div className="container-x relative flex flex-col items-start justify-between gap-6 py-14 md:flex-row md:items-center">
          <h2 className="max-w-3xl font-display text-4xl font-extrabold uppercase leading-[0.95] text-white sm:text-5xl">
            Everything you need to build.
            <br />
            <span className="text-ink">All in one place.</span>
          </h2>
          <Link href="/shop" className="btn-dark shrink-0 px-7 py-4">
            Start shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ───────── WHY US ───────── */}
      <section className="container-x py-16 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <p className="eyebrow">Why Brieveways</p>
            <h2 className="section-title mt-2">Why customers choose us</h2>
            <p className="mt-4 leading-relaxed text-char/70">
              Whether you&apos;re a contractor on site or a homeowner fixing a tap, we make it easy to get the right materials at the right price.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-8">
            {[
              { icon: ShieldCheck, t: "Quality products", d: "Reliable building materials and tools selected for Kenyan construction conditions." },
              { icon: Tags, t: "Competitive prices", d: "Clear KES pricing with offers you can see before you buy — no surprises at checkout." },
              { icon: Headphones, t: "Reliable customer service", d: "Talk to our team or our AI assistant for help choosing the right products." },
              { icon: Clock4, t: "Convenient ordering", d: "Order online any time, pay with M-PESA or card, and track your order status." },
              { icon: Truck, t: "Reliable delivery arrangements", d: "Delivery around Joska and surrounding areas, or collect from our store." },
              { icon: Bot, t: "Smart product search", d: "Search the way you speak — “mabati”, “kango” or “paint for outside walls”." },
            ].map(({ icon: Icon, t, d }) => (
              <div key={t} className="rounded-xl border border-char/10 p-5 transition-colors hover:border-brand/40">
                <Icon className="h-6 w-6 text-brand" />
                <h3 className="mt-3 text-lg font-bold uppercase">{t}</h3>
                <p className="mt-1 text-sm leading-relaxed text-char/70">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── TESTIMONIALS (genuine reviews only) ───────── */}
      <section className="bg-ink py-16 text-white lg:py-20">
        <div className="container-x">
          <p className="eyebrow">Customer voices</p>
          <h2 className="mt-2 font-display text-3xl font-bold uppercase sm:text-4xl">What our customers say</h2>
          {reviews.length > 0 ? (
            <div className="mt-8 grid gap-5 md:grid-cols-3">
              {reviews.map((r) => (
                <figure key={r.id} className="rounded-xl border border-white/10 bg-white/5 p-6">
                  <Stars rating={r.rating} />
                  <blockquote className="mt-3 text-white/80">
                    <p className="font-semibold text-white">“{r.title}”</p>
                    <p className="mt-2 line-clamp-4 text-sm leading-relaxed">{r.body}</p>
                  </blockquote>
                  <figcaption className="mt-4 text-xs text-white/50">
                    {r.user.name.split(" ")[0]} · on <Link href={`/products/${r.product.slug}`} className="text-brand hover:underline">{r.product.name}</Link>
                    {r.verified && <span className="ml-2 text-emerald-400">Verified purchase</span>}
                  </figcaption>
                </figure>
              ))}
            </div>
          ) : (
            <div className="mt-8 flex flex-col items-start gap-4 rounded-xl border border-white/10 bg-white/5 p-8 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-4">
                <MessageSquareQuote className="h-10 w-10 shrink-0 text-brand" />
                <div>
                  <p className="text-lg font-semibold">Reviews from real customers will appear here.</p>
                  <p className="mt-1 text-sm text-white/60">Bought from us? Share your experience on the product page — it helps fellow builders choose with confidence.</p>
                </div>
              </div>
              <Link href="/account/orders" className="btn-primary shrink-0">Review a purchase</Link>
            </div>
          )}
        </div>
      </section>

      {/* ───────── NEWSLETTER ───────── */}
      <section className="container-x py-16">
        <div className="grid items-center gap-8 rounded-2xl bg-sand p-8 sm:p-12 lg:grid-cols-2">
          <div>
            <p className="eyebrow">Newsletter</p>
            <h2 className="section-title mt-2">Get offers &amp; new stock alerts</h2>
            <p className="mt-3 text-char/70">Be first to know about price drops on cement, iron sheets, tools and more.</p>
          </div>
          <NewsletterForm />
        </div>
      </section>
    </>
  );
}
