import "server-only";
import { randomBytes } from "node:crypto";
import { prisma } from "../db";
import { HttpError } from "../api";
import { markPaymentFailed, markPaymentSuccess, orderAccessToken } from "../orders";
import * as mpesa from "./mpesa";
import * as paystack from "./paystack";

/** Live mode needs PAYMENT_MODE=live AND credentials. Anything else is the clearly-labelled demo sandbox. */
export function paymentMode(method: "MPESA" | "CARD"): "live" | "demo" {
  if (process.env.PAYMENT_MODE !== "live") return "demo";
  if (method === "MPESA") return mpesa.mpesaConfigured() ? "live" : "demo";
  return paystack.paystackConfigured() ? "live" : "demo";
}

const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

async function payableOrder(orderNumber: string) {
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order) throw new HttpError(404, "Order not found.");
  if (order.paymentStatus === "PAID") throw new HttpError(409, "This order has already been paid.");
  if (order.status === "CANCELLED") throw new HttpError(409, "This order was cancelled.");
  return order;
}

// ───────────────────────── M-PESA ─────────────────────────

export async function initiateMpesa(orderNumber: string, phone: string) {
  const order = await payableOrder(orderNumber);
  if (order.paymentMethod !== "MPESA") throw new HttpError(400, "This order uses a different payment method.");
  const pending = await prisma.payment.findFirst({
    where: { orderId: order.id, status: "PENDING", createdAt: { gt: new Date(Date.now() - 60_000) } },
  });
  if (pending) throw new HttpError(429, "A payment request was sent less than a minute ago. Please check your phone.");

  const mode = paymentMode("MPESA");
  if (mode === "demo") {
    const payment = await prisma.payment.create({
      data: {
        orderId: order.id,
        method: "MPESA",
        provider: "DEMO",
        isDemo: true,
        amount: order.total,
        phone,
        merchantRequestId: `DEMO-${randomBytes(6).toString("hex")}`,
        checkoutRequestId: `DEMO-ws_CO_${randomBytes(8).toString("hex")}`,
      },
    });
    await prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "PENDING" } });
    return {
      paymentId: payment.id,
      mode,
      message: "DEMO MODE: no STK prompt was sent and no money will move. Use the sandbox buttons to simulate the customer's response.",
    };
  }

  const r = await mpesa.stkPush({ phone, amount: order.total, accountRef: order.orderNumber.replace(/-/g, "").slice(-12), description: "Hardware" });
  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      method: "MPESA",
      provider: "DARAJA",
      amount: order.total,
      phone,
      merchantRequestId: r.merchantRequestId,
      checkoutRequestId: r.checkoutRequestId,
    },
  });
  await prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "PENDING" } });
  return { paymentId: payment.id, mode, message: r.customerMessage || "Check your phone and enter your M-PESA PIN to complete payment." };
}

/** Processes a Daraja STK callback (real or simulated). Verifies amount and, in live mode, re-queries Daraja. */
export async function processMpesaCallback(body: unknown, opts: { simulated: boolean }) {
  const cb = mpesa.parseCallback(body);
  if (!cb) throw new HttpError(400, "Malformed callback");
  const payment = await prisma.payment.findUnique({ where: { checkoutRequestId: cb.CheckoutRequestID } });
  if (!payment) throw new HttpError(404, "Unknown payment");
  if (payment.isDemo !== opts.simulated) throw new HttpError(400, "Callback mode mismatch");
  if (payment.status !== "PENDING") return payment.status;

  if (cb.ResultCode !== 0) {
    await markPaymentFailed(payment.id, cb.ResultDesc || "Payment was not completed", body);
    return "FAILED";
  }
  const meta = mpesa.callbackMeta(cb);
  if (meta.amount < payment.amount) {
    await markPaymentFailed(payment.id, `Amount mismatch: received ${meta.amount}, expected ${payment.amount}`, body);
    return "FAILED";
  }
  if (!opts.simulated) {
    // Defence in depth: confirm with Daraja before trusting the callback.
    const q = await mpesa.stkQuery(cb.CheckoutRequestID);
    if (q.resultCode !== "0") {
      await prisma.payment.update({ where: { id: payment.id }, data: { resultDesc: `Callback not confirmed by query: ${q.resultDesc}` } });
      return "PENDING";
    }
  }
  await markPaymentSuccess(payment.id, meta.receipt, body);
  return "SUCCESS";
}

/** Polled by the payment page. In live mode, queries Daraja if the callback hasn't arrived yet. */
export async function refreshMpesaStatus(paymentId: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) throw new HttpError(404, "Payment not found");
  if (payment.status !== "PENDING" || payment.isDemo || !payment.checkoutRequestId) return payment.status;
  if (Date.now() - payment.createdAt.getTime() < 20_000) return "PENDING"; // give the callback a chance first
  try {
    const q = await mpesa.stkQuery(payment.checkoutRequestId);
    if (q.resultCode === null) return "PENDING";
    if (q.resultCode === "0") {
      // Query confirms success but the receipt only arrives in the callback; record success now.
      await markPaymentSuccess(payment.id, null, { source: "stkQuery", ...q });
      return "SUCCESS";
    }
    await markPaymentFailed(payment.id, q.resultDesc, { source: "stkQuery", ...q });
    return "FAILED";
  } catch (e) {
    console.error("[mpesa] status query failed", e);
    return "PENDING";
  }
}

// ───────────────────────── Card (Paystack) ─────────────────────────

export async function initiateCard(orderNumber: string) {
  const order = await payableOrder(orderNumber);
  if (order.paymentMethod !== "CARD") throw new HttpError(400, "This order uses a different payment method.");
  const reference = `${order.orderNumber}-${randomBytes(4).toString("hex")}`;
  const mode = paymentMode("CARD");
  const token = orderAccessToken(order.orderNumber);

  const payment = await prisma.payment.create({
    data: {
      orderId: order.id,
      method: "CARD",
      provider: mode === "demo" ? "DEMO" : "PAYSTACK",
      isDemo: mode === "demo",
      amount: order.total,
      reference,
    },
  });
  await prisma.order.update({ where: { id: order.id }, data: { paymentStatus: "PENDING" } });

  if (mode === "demo") {
    return { mode, redirectUrl: `/checkout/card-sandbox?ref=${encodeURIComponent(reference)}&t=${token}`, paymentId: payment.id };
  }
  const url = await paystack.initializeTransaction({
    email: order.email,
    amount: order.total,
    reference,
    orderNumber: order.orderNumber,
    callbackUrl: `${siteUrl()}/api/payments/card/verify?t=${token}`,
  });
  return { mode, redirectUrl: url, paymentId: payment.id };
}

/** Verifies a card payment with Paystack's API (never trusts the browser redirect alone). */
export async function verifyCard(reference: string) {
  const payment = await prisma.payment.findUnique({ where: { reference } });
  if (!payment) throw new HttpError(404, "Payment not found");
  if (payment.status !== "PENDING" || payment.isDemo) return payment;
  const tx = await paystack.verifyTransaction(reference);
  if (tx.status === "success" && tx.currency === "KES" && tx.amount >= payment.amount * 100) {
    await markPaymentSuccess(payment.id, String(tx.id), tx);
  } else if (["failed", "abandoned", "reversed"].includes(tx.status)) {
    await markPaymentFailed(payment.id, tx.gateway_response || tx.status, tx);
  }
  return prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
}

/** Sandbox-only: simulates the gateway's decision for a demo card payment. */
export async function simulateCard(reference: string, approve: boolean) {
  const payment = await prisma.payment.findUnique({ where: { reference } });
  if (!payment || !payment.isDemo) throw new HttpError(404, "Demo payment not found");
  if (paymentMode("CARD") !== "demo") throw new HttpError(403, "Simulation is disabled in live mode");
  if (approve) await markPaymentSuccess(payment.id, `DEMO-${randomBytes(4).toString("hex").toUpperCase()}`, { simulated: true });
  else await markPaymentFailed(payment.id, "Declined in sandbox simulation", { simulated: true });
  return prisma.payment.findUniqueOrThrow({ where: { id: payment.id }, include: { order: true } });
}
