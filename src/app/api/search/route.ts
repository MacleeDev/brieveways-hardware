import { prisma } from "@/lib/db";
import { handler, json, limit } from "@/lib/api";
import { searchProducts, type SortKey } from "@/lib/search/engine";

export const dynamic = "force-dynamic";

// Public smart-search endpoint used by the header search bar. Independent of the AI assistant.
export const GET = handler(async (req: Request) => {
  limit(req, "search", 120, 60_000);
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").slice(0, 200);
  const lim = Math.min(Number(url.searchParams.get("limit") ?? 8) || 8, 24);
  const r = await searchProducts({
    query: q,
    category: url.searchParams.get("category") || undefined,
    sort: (url.searchParams.get("sort") as SortKey) || undefined,
    limit: lim,
  });
  // log meaningful, completed queries only (debounced typing produces many partials)
  if (q.trim().length >= 3 && url.searchParams.get("log") !== "0") {
    await prisma.searchLog.create({
      data: { query: q.trim(), source: "SEARCH_BAR", resultsCount: r.total, detectedCategory: r.interpretation.category?.name },
    });
  }
  return json(r);
});
