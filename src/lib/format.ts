export function formatKES(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString("en-KE")}`;
}

export function effectivePrice(p: { price: number; discountPrice: number | null }): number {
  return p.discountPrice != null && p.discountPrice < p.price ? p.discountPrice : p.price;
}

export type Availability = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export function availabilityOf(p: { stock: number; lowStockThreshold: number }): Availability {
  if (p.stock <= 0) return "OUT_OF_STOCK";
  if (p.stock <= p.lowStockThreshold) return "LOW_STOCK";
  return "IN_STOCK";
}

export const AVAILABILITY_LABEL: Record<Availability, string> = {
  IN_STOCK: "In stock",
  LOW_STOCK: "Low stock",
  OUT_OF_STOCK: "Out of stock",
};

export function formatDate(d: Date | string, withTime = false): string {
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleString("en-KE", {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
    timeZone: "Africa/Nairobi",
  });
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/["'’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function parseSpecs(json: string): Record<string, string> {
  try {
    const v = JSON.parse(json);
    if (v && typeof v === "object" && !Array.isArray(v)) {
      return Object.fromEntries(Object.entries(v).map(([k, val]) => [k, String(val)]));
    }
  } catch {}
  return {};
}

/** Normalise Kenyan phone numbers to 2547XXXXXXXX / 2541XXXXXXXX. Returns null if invalid. */
export function normalizeKenyanPhone(input: string): string | null {
  const digits = input.replace(/[^\d+]/g, "").replace(/^\+/, "");
  let n = digits;
  if (/^0[17]\d{8}$/.test(n)) n = "254" + n.slice(1);
  else if (/^[17]\d{8}$/.test(n)) n = "254" + n;
  if (/^254[17]\d{8}$/.test(n)) return n;
  return null;
}

export function maskPhone(p: string): string {
  return p.length > 6 ? p.slice(0, 5) + "•••" + p.slice(-3) : p;
}
