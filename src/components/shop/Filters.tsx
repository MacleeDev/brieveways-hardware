"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { SlidersHorizontal, X } from "lucide-react";

type Cat = { name: string; slug: string; count: number };

export function SortSelect() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  return (
    <label className="flex items-center gap-2 text-sm">
      <span className="hidden text-steel sm:inline">Sort by</span>
      <select
        className="input w-auto py-2"
        value={params.get("sort") ?? "relevance"}
        onChange={(e) => {
          const p = new URLSearchParams(params);
          if (e.target.value === "relevance") p.delete("sort");
          else p.set("sort", e.target.value);
          p.delete("page");
          router.push(`${pathname}?${p.toString()}`);
        }}
        aria-label="Sort products"
      >
        <option value="relevance">Best match</option>
        <option value="price_asc">Price: low to high</option>
        <option value="price_desc">Price: high to low</option>
        <option value="newest">Newest arrivals</option>
        <option value="name">Name A–Z</option>
      </select>
    </label>
  );
}

export function Filters({ categories, fixedCategory }: { categories: Cat[]; fixedCategory?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const [min, setMin] = useState(params.get("min") ?? "");
  const [max, setMax] = useState(params.get("max") ?? "");

  useEffect(() => {
    setMin(params.get("min") ?? "");
    setMax(params.get("max") ?? "");
  }, [params]);

  const apply = (changes: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) {
      if (v == null || v === "") p.delete(k);
      else p.set(k, v);
    }
    p.delete("page");
    router.push(`${pathname}?${p.toString()}`);
    setOpen(false);
  };

  const current = params.get("category") ?? "";
  const avail = params.get("stock") ?? "";

  const body = (
    <div className="space-y-7">
      {!fixedCategory && (
        <div>
          <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-steel">Category</h3>
          <ul className="space-y-1">
            <li>
              <button onClick={() => apply({ category: null })} className={`flex w-full justify-between rounded-md px-2.5 py-1.5 text-left text-sm ${!current ? "bg-brand-light/50 font-semibold text-brand-dark" : "hover:bg-sand"}`}>
                All categories
              </button>
            </li>
            {categories.map((c) => (
              <li key={c.slug}>
                <button
                  onClick={() => apply({ category: c.slug })}
                  className={`flex w-full justify-between rounded-md px-2.5 py-1.5 text-left text-sm ${current === c.slug ? "bg-brand-light/50 font-semibold text-brand-dark" : "hover:bg-sand"}`}
                >
                  <span>{c.name}</span>
                  <span className="text-steel">{c.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-steel">Price (KES)</h3>
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            apply({ min, max });
          }}
        >
          <input className="input px-2.5 py-2" inputMode="numeric" placeholder="Min" value={min} onChange={(e) => setMin(e.target.value.replace(/\D/g, ""))} aria-label="Minimum price" />
          <span className="text-steel">–</span>
          <input className="input px-2.5 py-2" inputMode="numeric" placeholder="Max" value={max} onChange={(e) => setMax(e.target.value.replace(/\D/g, ""))} aria-label="Maximum price" />
          <button className="btn-dark btn-sm py-2.5">Go</button>
        </form>
        <div className="mt-3 flex flex-wrap gap-2">
          {[
            ["Under 1,000", "", "1000"],
            ["1,000 – 5,000", "1000", "5000"],
            ["5,000 – 15,000", "5000", "15000"],
            ["15,000+", "15000", ""],
          ].map(([l, a, b]) => (
            <button key={l} onClick={() => apply({ min: a, max: b })} className="rounded-full border border-char/15 px-3 py-1 text-xs hover:border-brand hover:text-brand">
              {l}
            </button>
          ))}
        </div>
      </div>
      <div>
        <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-steel">Availability</h3>
        <div className="space-y-1.5 text-sm">
          {[
            ["", "All products"],
            ["in", "In stock only"],
            ["out", "Out of stock"],
          ].map(([v, l]) => (
            <label key={v} className="flex cursor-pointer items-center gap-2">
              <input type="radio" name="stock" checked={avail === v} onChange={() => apply({ stock: v })} className="accent-brand" />
              {l}
            </label>
          ))}
        </div>
      </div>
      {(params.get("min") || params.get("max") || avail || (!fixedCategory && current)) && (
        <button onClick={() => apply({ min: null, max: null, stock: null, category: fixedCategory ? null : null })} className="text-sm font-semibold text-bad hover:underline">
          Clear filters
        </button>
      )}
    </div>
  );

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-outline btn-sm lg:hidden">
        <SlidersHorizontal className="h-4 w-4" /> Filters
      </button>
      <aside className="hidden lg:block">{body}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Filters">
          <div className="absolute inset-0 bg-ink/60" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 right-0 w-[86%] max-w-sm overflow-y-auto bg-white p-5">
            <div className="mb-6 flex items-center justify-between">
              <h2 className="font-display text-2xl font-bold uppercase">Filters</h2>
              <button onClick={() => setOpen(false)} aria-label="Close filters" className="rounded-full p-2 hover:bg-sand">
                <X className="h-5 w-5" />
              </button>
            </div>
            {body}
          </div>
        </div>
      )}
    </>
  );
}
