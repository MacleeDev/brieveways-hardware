import "server-only";
import { prisma } from "../db";
import { availabilityOf, effectivePrice, type Availability } from "../format";
import { CATEGORY_KEYWORDS, SOFT_WORDS, STOPWORDS, SYNONYMS } from "./vocabulary";

export type SortKey = "relevance" | "price_asc" | "price_desc" | "newest" | "name";

export type SearchProduct = {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  discountPrice: number | null;
  effectivePrice: number;
  stock: number;
  availability: Availability;
  unit: string;
  image: string | null;
  shortDescription: string;
  category: { name: string; slug: string };
  isFeatured: boolean;
  createdAt: string;
};

export type SearchOptions = {
  query?: string;
  category?: string; // slug – explicit filter
  minPrice?: number;
  maxPrice?: number;
  inStockOnly?: boolean;
  sort?: SortKey;
  limit?: number;
  /** When true, constraints in the text (e.g. "under 5,000", "cheapest") are applied. */
  interpret?: boolean;
};

export type Interpretation = {
  terms: string[];
  corrections: { from: string; to: string }[];
  category: { name: string; slug: string } | null;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly: boolean;
  sort: SortKey;
  summary: string;
};

export type SearchResult = {
  products: SearchProduct[];
  total: number;
  interpretation: Interpretation;
};

// ───────────────────────── text helpers ─────────────────────────

export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/(\d),(\d{3})/g, "$1$2") // 5,000 → 5000
    .replace(/(\d+(?:\.\d+)?)\s*k\b/g, (_, n) => String(Math.round(parseFloat(n) * 1000))) // 5k → 5000
    .replace(/[^a-z0-9.\s/"-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stem(w: string): string {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && /(ches|shes|sses|xes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) return w.slice(0, -1);
  return w;
}

function tokens(s: string): string[] {
  return normalize(s)
    .split(/[\s/-]+/)
    .map((t) => t.replace(/^[."]+|[."]+$/g, ""))
    .filter(Boolean);
}

/** Optimal-string-alignment Damerau–Levenshtein distance with early exit. */
export function editDistance(a: string, b: string, max = 2): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 0; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      rowMin = Math.min(rowMin, d[i][j]);
    }
    if (rowMin > max) return max + 1;
  }
  return d[a.length][b.length];
}

// ───────────────────────── intent parsing ─────────────────────────

type Parsed = {
  text: string;
  minPrice?: number;
  maxPrice?: number;
  inStockOnly: boolean;
  sort?: SortKey;
  affordable: boolean;
};

export function parseIntent(raw: string): Parsed {
  let text = normalize(raw);
  const out: Parsed = { text, inStockOnly: false, affordable: false };
  const num = String.raw`(?:kes|ksh|kshs|sh)?\s*(\d+(?:\.\d+)?)\s*(?:kes|ksh|kshs|shillings|bob|\/-)?`;

  const between = new RegExp(String.raw`between\s+${num}\s+(?:and|to|-)\s+${num}`).exec(text);
  if (between) {
    out.minPrice = Number(between[1]);
    out.maxPrice = Number(between[2]);
    text = text.replace(between[0], " ");
  }
  const max = new RegExp(String.raw`(?:under|below|less than|cheaper than|not more than|max(?:imum)?|within|up ?to|at most|budget(?: of)?)\s+${num}`).exec(text);
  if (max) {
    out.maxPrice = Number(max[1]);
    text = text.replace(max[0], " ");
  }
  const min = new RegExp(String.raw`(?:over|above|more than|at least|from|min(?:imum)?)\s+${num}`).exec(text);
  if (min) {
    out.minPrice = Number(min[1]);
    text = text.replace(min[0], " ");
  }
  if (/\bcheapest\b|\blowest price\b|\bleast expensive\b/.test(text)) out.sort = "price_asc";
  else if (/\b(affordable|cheap|cheaper|budget|inexpensive|low cost|economical)\b/.test(text)) out.affordable = true;
  if (/\b(most expensive|premium|top of the range|highest price)\b/.test(text)) out.sort = "price_desc";
  if (/\b(newest|latest|new arrivals?|just arrived)\b/.test(text)) out.sort = "newest";
  if (/\b(available|in stock|in-stock)\b/.test(text) || out.sort === "price_asc") out.inStockOnly = /\b(available|in stock|in-stock)\b/.test(text);

  out.text = text.replace(/\s+/g, " ").trim();
  return out;
}

// ───────────────────────── catalogue cache (short-lived) ─────────────────────────

type IndexedProduct = SearchProduct & {
  nameTokens: Set<string>;
  tagTokens: Set<string>;
  catTokens: Set<string>;
  descTokens: Set<string>;
  nameNorm: string;
  tagNorm: string;
};

type Catalogue = {
  products: IndexedProduct[];
  categories: { id: string; name: string; slug: string; keywords: string[] }[];
  vocab: Set<string>;
  loadedAt: number;
};

let cache: Catalogue | null = null;
const CACHE_MS = 5_000; // keep prices & stock effectively live

export function invalidateSearchCache() {
  cache = null;
}

async function loadCatalogue(): Promise<Catalogue> {
  if (cache && Date.now() - cache.loadedAt < CACHE_MS) return cache;
  const [rows, cats] = await Promise.all([
    prisma.product.findMany({
      where: { isActive: true },
      include: { category: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
    }),
    prisma.category.findMany({ orderBy: { sortOrder: "asc" } }),
  ]);
  const vocab = new Set<string>();
  const categories = cats.map((c) => {
    const kw = (c.keywords ? c.keywords.split(",") : CATEGORY_KEYWORDS[c.slug] ?? []).map((k) => normalize(k)).filter(Boolean);
    for (const k of kw) for (const t of tokens(k)) vocab.add(stem(t));
    for (const t of tokens(c.name)) vocab.add(stem(t));
    return { id: c.id, name: c.name, slug: c.slug, keywords: kw };
  });
  const products: IndexedProduct[] = rows.map((p) => {
    const nameTokens = new Set(tokens(p.name).map(stem));
    const tagTokens = new Set(tokens(p.tags.replace(/,/g, " ")).map(stem));
    const catTokens = new Set(tokens(p.category.name).map(stem));
    const descTokens = new Set(tokens(`${p.shortDescription} ${p.description}`).map(stem));
    for (const t of [...nameTokens, ...tagTokens]) vocab.add(t);
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      price: p.price,
      discountPrice: p.discountPrice,
      effectivePrice: effectivePrice(p),
      stock: p.stock,
      availability: availabilityOf(p),
      unit: p.unit,
      image: p.images[0]?.url ?? null,
      shortDescription: p.shortDescription,
      category: { name: p.category.name, slug: p.category.slug },
      isFeatured: p.isFeatured,
      createdAt: p.createdAt.toISOString(),
      nameTokens,
      tagTokens,
      catTokens,
      descTokens,
      nameNorm: normalize(p.name),
      tagNorm: normalize(p.tags.replace(/,/g, " ")),
    };
  });
  cache = { products, categories, vocab, loadedAt: Date.now() };
  return cache;
}

// ───────────────────────── query understanding ─────────────────────────

function correctToken(t: string, vocab: Set<string>): string | null {
  if (vocab.has(t) || t.length < 3 || /\d/.test(t)) return null;
  const maxD = t.length <= 4 ? 1 : 2;
  let best: string | null = null;
  let bestD = maxD + 1;
  for (const v of vocab) {
    if (v.length < 3) continue;
    const d = editDistance(t, v, maxD);
    if (d < bestD || (d === bestD && best && v.length < best.length)) {
      best = v;
      bestD = d;
    }
  }
  if (best) return best;
  // partial word: "cem" → "cement"
  if (t.length >= 3) {
    for (const v of vocab) if (v.startsWith(t) && v.length - t.length <= 6) return v;
  }
  return null;
}

type WeightedTerm = { term: string; weight: number };

function detectCategory(text: string, terms: string[], cats: Catalogue["categories"]) {
  const scores = cats.map((c) => {
    let s = 0;
    for (const kw of c.keywords) {
      if (kw.includes(" ")) {
        if (text.includes(kw)) s += 3;
      } else if (terms.includes(stem(kw))) s += SOFT_WORDS.has(kw) ? 0.5 : 2;
    }
    const catNameTokens = tokens(c.name).map(stem).filter((t) => !SOFT_WORDS.has(t));
    for (const t of catNameTokens) if (terms.includes(t)) s += 2.5;
    return { c, s };
  });
  scores.sort((a, b) => b.s - a.s);
  const top = scores[0];
  if (!top || top.s < 2) return null;
  // ambiguous: two categories equally strong → no single detection
  if (scores[1] && scores[1].s === top.s) return null;
  return top.c;
}

// ───────────────────────── main search ─────────────────────────

export async function searchProducts(opts: SearchOptions): Promise<SearchResult> {
  const cat = await loadCatalogue();
  const interpret = opts.interpret ?? true;
  const raw = (opts.query ?? "").slice(0, 300);
  const parsed = interpret ? parseIntent(raw) : { text: normalize(raw), inStockOnly: false, affordable: false } as Parsed;

  // expand multi-word synonyms first
  let text = ` ${parsed.text} `;
  const extra: WeightedTerm[] = [];
  for (const [phrase, implied] of Object.entries(SYNONYMS)) {
    if (phrase.includes(" ") ? text.includes(` ${phrase} `) : new RegExp(`\\b${phrase}s?\\b`).test(text)) {
      for (const i of implied) extra.push({ term: stem(i), weight: 0.8 });
    }
  }
  text = text.trim();

  const corrections: { from: string; to: string }[] = [];
  const rawTokens = tokens(text).filter((t) => !STOPWORDS.has(t) && !/^\d+$/.test(t));
  const terms: WeightedTerm[] = [];
  for (const t0 of rawTokens) {
    const t = stem(t0);
    if (cat.vocab.has(t) || /\d/.test(t)) {
      terms.push({ term: t, weight: SOFT_WORDS.has(t) ? 0.3 : 1 });
      continue;
    }
    const fixed = correctToken(t, cat.vocab);
    if (fixed) {
      corrections.push({ from: t0, to: fixed });
      terms.push({ term: fixed, weight: 0.9 });
    } else if (!SOFT_WORDS.has(t)) {
      terms.push({ term: t, weight: 1 }); // unknown word – still try substring match
    }
  }
  for (const e of extra) if (!terms.some((x) => x.term === e.term)) terms.push(e);

  const termList = terms.map((t) => t.term);
  const correctedText = corrections.reduce((acc, c) => acc.replace(c.from, c.to), text);
  const detected = opts.category
    ? cat.categories.find((c) => c.slug === opts.category) ?? null
    : detectCategory(correctedText, termList, cat.categories);

  const minPrice = opts.minPrice ?? parsed.minPrice;
  const maxPrice = opts.maxPrice ?? parsed.maxPrice;
  const inStockOnly = opts.inStockOnly || parsed.inStockOnly;
  let sort: SortKey = opts.sort && opts.sort !== "relevance" ? opts.sort : parsed.sort ?? "relevance";

  const meaningful = terms.filter((t) => t.weight >= 0.5);
  const scored = cat.products
    .filter((p) => (opts.category ? p.category.slug === opts.category : true))
    .filter((p) => (minPrice != null ? p.effectivePrice >= minPrice : true))
    .filter((p) => (maxPrice != null ? p.effectivePrice <= maxPrice : true))
    .filter((p) => (inStockOnly ? p.stock > 0 : true))
    .map((p) => {
      let score = 0;
      let matchedTerms = 0;
      for (const { term, weight } of terms) {
        let s = 0;
        if (p.sku.toLowerCase() === term) s = 25;
        else if (p.nameTokens.has(term)) s = 10;
        else if ([...p.nameTokens].some((n) => n.startsWith(term) && term.length >= 3)) s = 6;
        else if (p.tagTokens.has(term) || p.tagNorm.includes(term)) s = 6;
        else if (p.catTokens.has(term)) s = 4;
        else if (p.nameNorm.includes(term) && term.length >= 3) s = 4;
        else if (p.descTokens.has(term)) s = 1.5;
        if (s > 0 && weight >= 0.5) matchedTerms++;
        score += s * weight;
      }
      if (detected && p.category.slug === detected.slug) score += 5;
      if (meaningful.length > 1 && matchedTerms === meaningful.length) score *= 1.3; // all terms matched
      if (p.stock <= 0) score *= 0.85;
      return { p, score };
    });

  let hits: typeof scored;
  if (terms.length === 0) {
    // no text: browse (optionally within detected category)
    hits = scored.filter(({ p }) => (detected ? p.category.slug === detected.slug : true));
    if (sort === "relevance") sort = parsed.affordable ? "price_asc" : "relevance";
  } else {
    const top = Math.max(0, ...scored.map((s) => s.score));
    const threshold = Math.max(3, top * 0.3);
    hits = scored.filter((s) => s.score >= threshold);
    // If a category was detected but text matched poorly, show the category
    if (hits.length === 0 && detected) hits = scored.filter(({ p }) => p.category.slug === detected.slug);
  }

  if (parsed.affordable && sort === "relevance") {
    // keep relevance but strongly prefer lower prices among relevant hits
    const maxP = Math.max(1, ...hits.map((h) => h.p.effectivePrice));
    hits = hits.map((h) => ({ ...h, score: h.score * (1.25 - (0.5 * h.p.effectivePrice) / maxP) }));
  }

  const cmp: Record<SortKey, (a: (typeof hits)[number], b: (typeof hits)[number]) => number> = {
    relevance: (a, b) => b.score - a.score || Number(b.p.isFeatured) - Number(a.p.isFeatured) || a.p.name.localeCompare(b.p.name),
    price_asc: (a, b) => a.p.effectivePrice - b.p.effectivePrice,
    price_desc: (a, b) => b.p.effectivePrice - a.p.effectivePrice,
    newest: (a, b) => b.p.createdAt.localeCompare(a.p.createdAt),
    name: (a, b) => a.p.name.localeCompare(b.p.name),
  };
  // out-of-stock items sink to the bottom for price sorts, so "cheapest available" works
  hits.sort((a, b) => {
    if (sort.startsWith("price") && (a.p.stock > 0) !== (b.p.stock > 0)) return a.p.stock > 0 ? -1 : 1;
    return cmp[sort](a, b);
  });

  const total = hits.length;
  const limited = opts.limit ? hits.slice(0, opts.limit) : hits;
  const products: SearchProduct[] = limited.map(({ p }) => strip(p));

  const parts: string[] = [];
  if (detected) parts.push(`in ${detected.name}`);
  if (minPrice != null && maxPrice != null) parts.push(`between KES ${minPrice.toLocaleString()} and KES ${maxPrice.toLocaleString()}`);
  else if (maxPrice != null) parts.push(`under KES ${maxPrice.toLocaleString()}`);
  else if (minPrice != null) parts.push(`from KES ${minPrice.toLocaleString()}`);
  if (inStockOnly) parts.push("in stock only");
  if (sort === "price_asc") parts.push("cheapest first");
  if (sort === "price_desc") parts.push("highest price first");
  if (sort === "newest") parts.push("newest first");
  if (parsed.affordable) parts.push("affordable options first");

  return {
    products,
    total,
    interpretation: {
      terms: termList,
      corrections,
      category: detected ? { name: detected.name, slug: detected.slug } : null,
      minPrice,
      maxPrice,
      inStockOnly,
      sort,
      summary: parts.join(", "),
    },
  };
}

function strip(p: IndexedProduct): SearchProduct {
  const { nameTokens, tagTokens, catTokens, descTokens, nameNorm, tagNorm, ...rest } = p;
  void nameTokens; void tagTokens; void catTokens; void descTokens; void nameNorm; void tagNorm;
  return rest;
}

/** Map a free-text term to the store category it belongs to (used by the assistant). */
export async function resolveCategory(term: string) {
  const r = await searchProducts({ query: term, limit: 5 });
  if (r.interpretation.category) return r.interpretation.category;
  // fall back to majority category of top hits
  const counts = new Map<string, { name: string; slug: string; n: number }>();
  for (const p of r.products) {
    const c = counts.get(p.category.slug) ?? { ...p.category, n: 0 };
    c.n++;
    counts.set(p.category.slug, c);
  }
  const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  return best ? { name: best.name, slug: best.slug } : null;
}
