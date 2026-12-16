"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Compass, Loader2 } from "lucide-react";

type Resp = {
  total: number;
  products: { name: string; slug: string; category: { name: string; slug: string } }[];
  interpretation: { category: { name: string; slug: string } | null; corrections: { from: string; to: string }[] };
};

const EXAMPLES = ["cement", "PVC pipes", "drills", "nails and screws", "roofing sheets", "kango", "mabati", "binding wire"];

/** Maps everyday / trade terms to the right store category. Uses the same smart search engine as the site search. */
export function CategoryFinder() {
  const [q, setQ] = useState("");
  const [r, setR] = useState<Resp | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (q.trim().length < 2) {
      setR(null);
      return;
    }
    const t = setTimeout(async () => {
      setBusy(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(q)}&limit=5&log=0`);
        if (res.ok) setR(await res.json());
      } finally {
        setBusy(false);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  // Prefer the detected category; otherwise the most common category among top matches.
  let cat = r?.interpretation.category ?? null;
  if (!cat && r?.products.length) {
    const counts = new Map<string, { name: string; slug: string; n: number }>();
    for (const p of r.products) counts.set(p.category.slug, { ...p.category, n: (counts.get(p.category.slug)?.n ?? 0) + 1 });
    cat = [...counts.values()].sort((a, b) => b.n - a.n)[0] ?? null;
  }

  return (
    <div className="mt-6 rounded-2xl border border-char/10 bg-sand p-5 sm:p-6">
      <label htmlFor="finder" className="flex items-center gap-2 font-display text-xl font-bold uppercase">
        <Compass className="h-5 w-5 text-brand" /> Which category is it in?
      </label>
      <div className="relative mt-3 max-w-xl">
        <input id="finder" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a product or trade term…" className="input pr-10" autoComplete="off" />
        {busy && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-steel" />}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} onClick={() => setQ(e)} className="rounded-full border border-char/15 bg-white px-3 py-1 text-xs hover:border-brand hover:text-brand">
            {e}
          </button>
        ))}
      </div>
      {q.trim().length >= 2 && r && (
        <div className="mt-4" aria-live="polite">
          {cat ? (
            <Link href={`/categories/${cat.slug}?q=${encodeURIComponent(q)}`} className="group flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm hover:shadow-card">
              <span>
                <span className="text-sm text-steel">
                  “{q}”{r.interpretation.corrections.length > 0 && ` (${r.interpretation.corrections.map((c) => c.to).join(", ")})`} →
                </span>
                <span className="block font-display text-2xl font-bold uppercase text-ink group-hover:text-brand">{cat.name}</span>
                <span className="text-xs text-steel">{r.total} matching product{r.total === 1 ? "" : "s"}</span>
              </span>
              <ArrowRight className="h-5 w-5 text-brand transition-transform group-hover:translate-x-1" />
            </Link>
          ) : (
            <p className="rounded-xl bg-white p-4 text-sm text-steel">We don&apos;t have a match for “{q}” yet. Try another word, or ask our AI assistant.</p>
          )}
        </div>
      )}
    </div>
  );
}
