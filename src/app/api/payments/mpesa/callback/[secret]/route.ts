import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { HttpError } from "@/lib/api";
import { processMpesaCallback } from "@/lib/payments";

// Daraja calls this URL after the customer responds to the STK prompt.
// The secret path segment blocks random callers; the payment is then re-verified with Daraja's query API.
export async function POST(req: Request, { params }: { params: Promise<{ secret: string }> }) {
  const { secret } = await params;
  const expected = process.env.MPESA_CALLBACK_SECRET || "";
  const ok = expected.length > 0 && secret.length === expected.length && timingSafeEqual(Buffer.from(secret), Buffer.from(expected));
  if (!ok) return NextResponse.json({ ResultCode: 1, ResultDesc: "Rejected" }, { status: 403 });
  try {
    const body = await req.json();
    await processMpesaCallback(body, { simulated: false });
  } catch (e) {
    if (!(e instanceof HttpError)) console.error("[mpesa] callback error", e);
  }
  // Always acknowledge so Daraja doesn't retry indefinitely; state is reconciled by status queries.
  return NextResponse.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
