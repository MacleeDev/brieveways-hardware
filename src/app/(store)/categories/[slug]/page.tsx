import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { Listing, type ListingParams } from "@/components/shop/Listing";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<ListingParams> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = await prisma.category.findUnique({ where: { slug } });
  if (!c) return {};
  return {
    title: `${c.name} in Nairobi – Buy Online`,
    description: `${c.description} Shop ${c.name.toLowerCase()} at BRIEVEWAYS HARDWARE, Joska, Nairobi. Prices in KES, pay with M-PESA.`,
    alternates: { canonical: `/categories/${c.slug}` },
    openGraph: { images: [`/images/categories/${c.slug}.svg`] },
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const sp = await searchParams;
  const c = await prisma.category.findUnique({ where: { slug } });
  if (!c) notFound();
  return (
    <>
      <div className="bg-ink text-white">
        <div className="bg-blueprint">
          <div className="container-x py-10">
            <nav className="text-xs text-white/50" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-brand">Home</Link> / <Link href="/categories" className="hover:text-brand">Categories</Link> / <span className="text-white/80">{c.name}</span>
            </nav>
            <h1 className="mt-2 font-display text-4xl font-extrabold uppercase sm:text-5xl">{c.name}</h1>
            <p className="mt-2 max-w-2xl text-white/70">{c.description}</p>
            <form action={`/categories/${c.slug}`} className="mt-5 flex max-w-md gap-2" role="search">
              <label htmlFor="cat-q" className="sr-only">Search in {c.name}</label>
              <input id="cat-q" name="q" defaultValue={sp.q ?? ""} placeholder={`Search in ${c.name}…`} className="input border-white/15 bg-white/10 text-white placeholder:text-white/40" />
              <button className="btn-primary">Search</button>
            </form>
          </div>
        </div>
      </div>
      <div className="container-x py-10">
        <Listing params={sp} fixedCategory={c.slug} basePath={`/categories/${c.slug}`} />
      </div>
    </>
  );
}
