import "server-only";
import { prisma } from "./db";

/** Paid orders split into real revenue vs sandbox (demo) payments. Cancelled orders are excluded. */
export async function paidOrders(since?: Date) {
  const orders = await prisma.order.findMany({
    where: { paymentStatus: "PAID", status: { not: "CANCELLED" }, ...(since ? { createdAt: { gte: since } } : {}) },
    select: { id: true, total: true, createdAt: true, payments: { where: { status: "SUCCESS" }, select: { isDemo: true } } },
  });
  return orders.map((o) => ({ ...o, isDemo: o.payments.length > 0 && o.payments.every((p) => p.isDemo) }));
}

const nairobiDay = (d: Date) => new Date(d.getTime() + 3 * 36e5).toISOString().slice(0, 10);

export function bucketDaily(orders: { total: number; createdAt: Date }[], days: number) {
  const map = new Map<string, { value: number; n: number }>();
  for (let i = days - 1; i >= 0; i--) map.set(nairobiDay(new Date(Date.now() - i * 864e5)), { value: 0, n: 0 });
  for (const o of orders) {
    const k = nairobiDay(o.createdAt);
    const b = map.get(k);
    if (b) { b.value += o.total; b.n++; }
  }
  return [...map.entries()].map(([k, v]) => ({
    label: new Date(k).toLocaleDateString("en-KE", { day: "numeric", month: "short" }),
    value: v.value,
    sub: `${v.n} order${v.n === 1 ? "" : "s"}`,
  }));
}

export function bucketWeekly(orders: { total: number; createdAt: Date }[], weeks: number) {
  const now = Date.now();
  const out = Array.from({ length: weeks }, (_, i) => {
    const start = new Date(now - (weeks - i) * 7 * 864e5);
    return { start, value: 0, n: 0 };
  });
  for (const o of orders) {
    const idx = weeks - 1 - Math.floor((now - o.createdAt.getTime()) / (7 * 864e5));
    if (idx >= 0 && idx < weeks) { out[idx].value += o.total; out[idx].n++; }
  }
  return out.map((w) => ({ label: `w/c ${w.start.toLocaleDateString("en-KE", { day: "numeric", month: "short" })}`, value: w.value, sub: `${w.n} orders` }));
}

export function bucketMonthly(orders: { total: number; createdAt: Date }[], months: number) {
  const now = new Date();
  const keys = Array.from({ length: months }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (months - 1 - i), 1);
    return { key: `${d.getFullYear()}-${d.getMonth()}`, label: d.toLocaleDateString("en-KE", { month: "short", year: "2-digit" }), value: 0, n: 0 };
  });
  for (const o of orders) {
    const k = keys.find((x) => x.key === `${o.createdAt.getFullYear()}-${o.createdAt.getMonth()}`);
    if (k) { k.value += o.total; k.n++; }
  }
  return keys.map((k) => ({ label: k.label, value: k.value, sub: `${k.n} orders` }));
}
