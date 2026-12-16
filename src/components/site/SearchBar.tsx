"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { formatKES } from "@/lib/format";

type Suggestion = {
  id: string;
  name: string;
  slug: string;
  effectivePrice: number;
  availability: "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";
  image: string | null;
  category: { name: string; slug: string };
};
type Resp = {
  products: Suggestion[];
  total: number;
  interpretation: { category: { name: string; slug: string } | null; summary: string; corrections: { from: string; to: string }[] };
};

const EXAMPLES = ["cement for a 3-bedroom house", "affordable electric drills", "plumbing under KES 5,000", "paint for exterior walls"];

export function SearchBar({ className = "", autoFocus = false, onNavigate }: { className?: string; autoFocus?: boolean; onNavigate?: () => void }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [data, setData] = useState<Resp | null>(null);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [placeholderIdx, setPlaceholderIdx] = useState(0);
  const listId = useId();
  const box = useRef<HTMLDivElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    const t = setInterval(() => setPlaceholderIdx((i) => (i + 1) % EXAMPLES.length), 3500);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const term = q.trim();
    if (term.length < 2) {
      setData(null);
      return;
    }
    const t = setTimeout(async () => {
      abort.current?.abort();
      const ctrl = new AbortController();
      abort.current = ctrl;
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(term)}&limit=6`, { signal: ctrl.signal });
        if (res.ok) {
          setData(await res.json());
          setActive(-1);
        }
      } catch {
        /* aborted */
      } finally {
        setLoading(false);
      }
    }, 220);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    onNavigate?.();
    router.push(href);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (active >= 0 && data?.products[active]) return go(`/products/${data.products[active].slug}`);
    if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
  };

  const showPanel = open && q.trim().length >= 2 && data;

  return (
    <div ref={box} className={`relative ${className}`}>
      <form onSubmit={submit} role="search" className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-steel" />
        <input
          type="search"
          value={q}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (!data) return;
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setActive((a) => Math.min(a + 1, data.products.length - 1));
            } else if (e.key === "ArrowUp") {
              e.preventDefault();
              setActive((a) => Math.max(a - 1, -1));
            } else if (e.key === "Escape") setOpen(false);
          }}
          placeholder={`Try “${EXAMPLES[placeholderIdx]}”`}
          aria-label="Search products"
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={!!showPanel}
          role="combobox"
          className="h-11 w-full rounded-full border border-char/15 bg-sand pl-10 pr-24 text-[15px] placeholder:text-steel/80 focus:border-brand focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand/20"
        />
        <span className="pointer-events-none absolute right-12 top-1/2 hidden -translate-y-1/2 items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-brand sm:flex">
          {loading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />} Smart
        </span>
        <button type="submit" aria-label="Search" className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-brand text-white hover:bg-brand-dark">
          <Search className="h-4 w-4" />
        </button>
      </form>

      {showPanel && (
        <div id={listId} role="listbox" className="absolute inset-x-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-char/10 bg-white text-left shadow-2xl">
          {(data.interpretation.category || data.interpretation.corrections.length > 0 || data.interpretation.summary) && (
            <div className="border-b border-char/5 bg-sand px-4 py-2.5 text-xs text-char/80">
              {data.interpretation.corrections.length > 0 && (
                <p>
                  Showing results for <b>{data.interpretation.corrections.map((c) => c.to).join(", ")}</b>
                </p>
              )}
              {data.interpretation.category && (
                <p>
                  Best match:{" "}
                  <button className="font-semibold text-brand-dark hover:underline" onClick={() => go(`/categories/${data.interpretation.category!.slug}`)}>
                    {data.interpretation.category.name} →
                  </button>
                </p>
              )}
            </div>
          )}
          {data.products.length === 0 ? (
            <p className="px-4 py-6 text-sm text-steel">No products match “{q}”. Try another word or ask our AI assistant.</p>
          ) : (
            <ul>
              {data.products.map((p, i) => (
                <li key={p.id} role="option" aria-selected={i === active}>
                  <button
                    onMouseEnter={() => setActive(i)}
                    onClick={() => go(`/products/${p.slug}`)}
                    className={`flex w-full items-center gap-3 px-4 py-2.5 text-left ${i === active ? "bg-brand-light/50" : ""}`}
                  >
                    <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md bg-sand">
                      {p.image && <Image src={p.image} alt="" fill sizes="44px" unoptimized className="object-cover" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-ink">{p.name}</span>
                      <span className="block text-xs text-steel">{p.category.name}</span>
                    </span>
                    <span className="text-right">
                      <span className="block text-sm font-bold">{formatKES(p.effectivePrice)}</span>
                      <span className={`block text-[11px] ${p.availability === "OUT_OF_STOCK" ? "text-bad" : "text-ok"}`}>
                        {p.availability === "OUT_OF_STOCK" ? "Out of stock" : "In stock"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button
            onClick={() => go(`/shop?q=${encodeURIComponent(q.trim())}`)}
            className="block w-full border-t border-char/5 px-4 py-3 text-center text-sm font-semibold text-brand-dark hover:bg-sand"
          >
            See all {data.total} result{data.total === 1 ? "" : "s"} →
          </button>
        </div>
      )}
    </div>
  );
}
