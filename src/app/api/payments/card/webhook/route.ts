import { NextResponse } from "next/server";
import { verifyWebhookSignature } from "@/lib/payments/paystack";
import { verifyCard } from "@/lib/payments";

// Paystack webhook: signature-checked, then re-verified via the API (never trusts the payload alone).
export async function POST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("x-paystack-signature"))) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  try {
    const event = JSON.parse(raw) as { event?: string; data?: { reference?: string } };
    if (event.event === "charge.success" && event.data?.reference) await verifyCard(event.data.reference);
  } catch (e) {
    console.error("[card] webhook error", e);
  }
  return NextResponse.json({ ok: true });
}
