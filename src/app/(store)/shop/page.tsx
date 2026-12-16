import type { Metadata } from "next";
import { Listing, type ListingParams } from "@/components/shop/Listing";

type Props = { searchParams: Promise<ListingParams> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { q } = await searchParams;
  return {
    title: q ? `Search: ${q}` : "Shop Hardware, Building Materials & Tools Online",
    description: "Browse cement, roofing sheets, plumbing supplies, electrical supplies, power tools, paints, steel, timber and fasteners. Prices in KES. Pay with M-PESA.",
    alternates: { canonical: "/shop" },
    robots: q ? { index: false } : undefined,
  };
}

export default async function ShopPage({ searchParams }: Props) {
  const params = await searchParams;
  return (
    <div className="container-x py-10">
      <nav className="text-xs text-steel" aria-label="Breadcrumb"><a href="/" className="hover:text-brand">Home</a> / <span>Shop</span></nav>
      <h1 className="section-title mt-2">{params.q ? "Search results" : "Shop all products"}</h1>
      <p className="mt-2 max-w-2xl text-char/70">Quality hardware, construction materials and tools — search in plain words, e.g. “paint for exterior walls” or “plumbing under 5k”.</p>
      <div className="mt-8">
        <Listing params={params} basePath="/shop" />
      </div>
    </div>
  );
}
