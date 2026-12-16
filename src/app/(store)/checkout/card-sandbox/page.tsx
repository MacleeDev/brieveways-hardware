import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FlaskConical } from "lucide-react";
import { prisma } from "@/lib/db";
import { canAccessOrder } from "@/lib/order-access";
import { formatKES } from "@/lib/format";
import { paymentMode } from "@/lib/payments";
import { CardSandboxButtons } from "@/components/checkout/CardSandboxButtons";

export const metadata: Metadata = { title: "Card Payment Sandbox", robots: { index: false } };

// Stand-in for the hosted card gateway while no live credentials are configured.
// It deliberately collects NO card details.
export default async function CardSandbox({ searchParams }: { searchParams: Promise<{ ref?: string; t?: string }> }) {
  const { ref = "", t = "" } = await searchParams;
  if (paymentMode("CARD") !== "demo") notFound();
  const payment = await prisma.payment.findUnique({ where: { reference: ref }, include: { order: true } });
  if (!payment || !payment.isDemo || !(await canAccessOrder(payment.order, t))) notFound();
  return (
    <div className="container-x max-w-lg py-16">
      <div className="card overflow-hidden">
        <div className="flex items-center gap-2 bg-amber-400 px-5 py-3 font-bold text-ink">
          <FlaskConical className="h-5 w-5" /> CARD GATEWAY SANDBOX – NOT A REAL PAYMENT
        </div>
        <div className="space-y-4 p-6">
          <p className="text-sm text-char/70">
            Live card payments (Paystack) aren&apos;t configured yet, so this page simulates the gateway&apos;s decision. No card details are collected and no money is charged.
          </p>
          <dl className="rounded-lg bg-sand p-4 text-sm">
            <div className="flex justify-between"><dt>Order</dt><dd className="font-semibold">{payment.order.orderNumber}</dd></div>
            <div className="flex justify-between"><dt>Amount</dt><dd className="font-semibold">{formatKES(payment.amount)}</dd></div>
            <div className="flex justify-between"><dt>Reference</dt><dd className="font-mono text-xs">{payment.reference}</dd></div>
          </dl>
          {payment.status === "PENDING" ? (
            <CardSandboxButtons reference={ref} token={t} orderNumber={payment.order.orderNumber} />
          ) : (
            <p className="text-sm">This sandbox payment is already {payment.status.toLowerCase()}.</p>
          )}
        </div>
      </div>
    </div>
  );
}
