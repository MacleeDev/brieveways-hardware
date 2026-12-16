import "server-only";
// Safaricom Daraja – Lipa Na M-PESA Online (STK Push).
// Docs: https://developer.safaricom.co.ke/APIs/MpesaExpressSimulate
// Credentials are read from server-side environment variables only.

const BASE = () => (process.env.MPESA_ENV === "production" ? "https://api.safaricom.co.ke" : "https://sandbox.safaricom.co.ke");

export function mpesaConfigured(): boolean {
  return !!(process.env.MPESA_CONSUMER_KEY && process.env.MPESA_CONSUMER_SECRET && process.env.MPESA_SHORTCODE && process.env.MPESA_PASSKEY);
}

let tokenCache: { token: string; exp: number } | null = null;

async function accessToken(): Promise<string> {
  if (tokenCache && tokenCache.exp > Date.now() + 30_000) return tokenCache.token;
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_CONSUMER_SECRET}`).toString("base64");
  const res = await fetch(`${BASE()}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) throw new Error(`Daraja auth failed (${res.status})`);
  const data = (await res.json()) as { access_token: string; expires_in: string };
  tokenCache = { token: data.access_token, exp: Date.now() + Number(data.expires_in) * 1000 };
  return data.access_token;
}

function timestamp(): string {
  // Daraja expects YYYYMMDDHHmmss in East Africa Time
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(new Date());
  const g = (t: string) => parts.find((p) => p.type === t)!.value;
  return `${g("year")}${g("month")}${g("day")}${g("hour") === "24" ? "00" : g("hour")}${g("minute")}${g("second")}`;
}

function password(ts: string) {
  return Buffer.from(`${process.env.MPESA_SHORTCODE}${process.env.MPESA_PASSKEY}${ts}`).toString("base64");
}

export function callbackUrl(): string {
  const base = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  return `${base}/api/payments/mpesa/callback/${process.env.MPESA_CALLBACK_SECRET}`;
}

export type StkPushResult = { merchantRequestId: string; checkoutRequestId: string; customerMessage: string };

export async function stkPush(opts: { phone: string; amount: number; accountRef: string; description: string }): Promise<StkPushResult> {
  const ts = timestamp();
  const res = await fetch(`${BASE()}/mpesa/stkpush/v1/processrequest`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Password: password(ts),
      Timestamp: ts,
      TransactionType: process.env.MPESA_TRANSACTION_TYPE || "CustomerPayBillOnline",
      Amount: Math.ceil(opts.amount),
      PartyA: opts.phone,
      PartyB: process.env.MPESA_SHORTCODE,
      PhoneNumber: opts.phone,
      CallBackURL: callbackUrl(),
      AccountReference: opts.accountRef.slice(0, 12),
      TransactionDesc: opts.description.slice(0, 13),
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, string>;
  if (!res.ok || data.ResponseCode !== "0") {
    throw new Error(data.errorMessage || data.ResponseDescription || `STK push failed (${res.status})`);
  }
  return { merchantRequestId: data.MerchantRequestID, checkoutRequestId: data.CheckoutRequestID, customerMessage: data.CustomerMessage };
}

/** Server-side status verification (used to confirm callbacks and for polling). */
export async function stkQuery(checkoutRequestId: string): Promise<{ resultCode: string | null; resultDesc: string }> {
  const ts = timestamp();
  const res = await fetch(`${BASE()}/mpesa/stkpushquery/v1/query`, {
    method: "POST",
    headers: { Authorization: `Bearer ${await accessToken()}`, "Content-Type": "application/json" },
    body: JSON.stringify({ BusinessShortCode: process.env.MPESA_SHORTCODE, Password: password(ts), Timestamp: ts, CheckoutRequestID: checkoutRequestId }),
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, string>;
  // While the customer hasn't acted yet Daraja returns an error "The transaction is being processed"
  if (data.ResultCode === undefined) return { resultCode: null, resultDesc: data.errorMessage || "Pending" };
  return { resultCode: String(data.ResultCode), resultDesc: data.ResultDesc };
}

export type StkCallback = {
  MerchantRequestID: string;
  CheckoutRequestID: string;
  ResultCode: number;
  ResultDesc: string;
  CallbackMetadata?: { Item: { Name: string; Value?: string | number }[] };
};

export function parseCallback(body: unknown): StkCallback | null {
  const cb = (body as { Body?: { stkCallback?: StkCallback } })?.Body?.stkCallback;
  if (!cb || typeof cb.CheckoutRequestID !== "string") return null;
  return cb;
}

export function callbackMeta(cb: StkCallback) {
  const items = cb.CallbackMetadata?.Item ?? [];
  const get = (n: string) => items.find((i) => i.Name === n)?.Value;
  return {
    amount: Number(get("Amount") ?? 0),
    receipt: get("MpesaReceiptNumber") ? String(get("MpesaReceiptNumber")) : null,
    phone: get("PhoneNumber") ? String(get("PhoneNumber")) : null,
  };
}
