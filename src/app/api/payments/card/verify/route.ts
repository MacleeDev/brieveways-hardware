import { NextResponse } from "next/server";
import { verifyCard } from "@/lib/payments";
import { prisma } from "@/lib/db";

// Paystack redirects the customer here. We verify server-side with Paystack before showing any result.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const reference = url.searchParams.get("reference") || url.searchParams.get("trxref") || "";
  const t = url.searchParams.get("t") || "";
  const payment = await prisma.payment.findUnique({ where: { reference }, include: { order: true } });
  if (!payment) return NextResponse.redirect(new URL("/track", req.url));
  try {
    await verifyCard(reference);
  } catch (e) {
    console.error("[card] verify failed", e);
  }
  return NextResponse.redirect(new URL(`/order/${payment.order.orderNumber}?t=${encodeURIComponent(t)}`, req.url));
}
