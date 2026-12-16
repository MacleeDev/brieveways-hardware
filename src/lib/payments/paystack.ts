import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
// Paystack – card payments in KES. Docs: https://paystack.com/docs/api/transaction/

const API = "https://api.paystack.co";

export function paystackConfigured(): boolean {
  return !!process.env.PAYSTACK_SECRET_KEY;
}

export async function initializeTransaction(opts: { email: string; amount: number; reference: string; callbackUrl: string; orderNumber: string }) {
  const res = await fetch(`${API}/transaction/initialize`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: opts.email,
      amount: Math.round(opts.amount * 100), // subunits
      currency: "KES",
      reference: opts.reference,
      callback_url: opts.callbackUrl,
      channels: ["card"],
      metadata: { orderNumber: opts.orderNumber },
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: { authorization_url: string } };
  if (!res.ok || !data.status || !data.data) throw new Error(data.message || `Card gateway error (${res.status})`);
  return data.data.authorization_url;
}

export async function verifyTransaction(reference: string) {
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}` },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as {
    status?: boolean;
    data?: { status: string; amount: number; currency: string; reference: string; id: number; gateway_response: string };
  };
  if (!res.ok || !data.status || !data.data) throw new Error("Unable to verify card payment");
  return data.data;
}

export function verifyWebhookSignature(rawBody: string, signature: string | null): boolean {
  if (!signature || !process.env.PAYSTACK_SECRET_KEY) return false;
  const expected = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}
