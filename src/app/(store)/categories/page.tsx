import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getCategoriesWithCounts } from "@/lib/catalog";
import { CategoryFinder } from "@/components/shop/CategoryFinder";

export const metadata: Metadata = {
  title: "Product Categories – Building Materials, Roofing, Plumbing, Tools",
  description: "Shop by category at BRIEVEWAYS HARDWARE, Joska: cement & building materials, roofing, plumbing, electrical, power tools, hand tools, paints, steel, timber and fasteners.",
  alternates: { canonical: "/categories" },
};

export default async function CategoriesPage() {
  const cats = await getCategoriesWithCounts();
  return (
    <div className="container-x py-10">
      <nav className="text-xs text-steel" aria-label="Breadcrumb"><Link href="/" className="hover:text-brand">Home</Link> / <span>Categories</span></nav>
      <h1 className="section-title mt-2">Shop by category</h1>
      <p className="mt-2 max-w-2xl text-char/70">Not sure where something lives? Type it below — “mabati”, “PVC pipes”, “kango” — and we&apos;ll point you to the right category.</p>
      <CategoryFinder />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <Link key={c.id} href={`/categories/${c.slug}`} className="group overflow-hidden rounded-xl border border-char/10 bg-white transition-shadow hover:shadow-card">
            <div className="relative aspect-[16/9] overflow-hidden bg-char">
              <Image src={`/images/categories/${c.slug}.svg`} alt={c.name} fill unoptimized sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-105" />
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold uppercase group-hover:text-brand">{c.name}</h2>
                <span className="text-sm text-steel">{c._count.products}</span>
              </div>
              <p className="mt-1 text-sm leading-relaxed text-char/70">{c.description}</p>
              <p className="mt-3 line-clamp-1 text-xs text-steel">Includes: {c.keywords.split(",").slice(0, 6).join(", ")}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-dark">Browse <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
