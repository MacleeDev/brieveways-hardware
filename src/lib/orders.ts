import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { effectivePrice } from "./format";
import { HttpError } from "./api";
import { ORDER_STATUS_LABEL, type OrderStatus, type PaymentMethod } from "./constants";
import { invalidateSearchCache } from "./search/engine";

export function generateOrderNumber(): string {
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = randomBytes(5);
  const rand = Array.from(bytes, (b) => alphabet[b % alphabet.length]).join("");
  return `BW-${ymd}-${rand}`;
}

/** Unguessable token that lets a guest view their own order confirmation / payment status. */
export function orderAccessToken(orderNumber: string): string {
  return createHmac("sha256", process.env.AUTH_SECRET!).update(`order:${orderNumber}`).digest("base64url").slice(0, 32);
}

export function verifyOrderAccessToken(orderNumber: string, token: string | null | undefined): boolean {
  if (!token) return false;
  const a = Buffer.from(orderAccessToken(orderNumber));
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

type CreateOrderInput = {
  cartId: string;
  userId: string | null;
  customerName: string;
  phone: string;
  email: string;
  fulfilment: "DELIVERY" | "PICKUP";
  deliveryLocation: string;
  deliveryAddress: string;
  notes: string;
  paymentMethod: PaymentMethod;
};

/**
 * Creates the order atomically: re-reads live prices, reserves stock with conditional
 * decrements (never below zero), snapshots prices into order items, logs inventory and clears the cart.
 */
export async function createOrder(input: CreateOrderInput) {
  const order = await prisma.$transaction(async (tx) => {
    const items = await tx.cartItem.findMany({ where: { cartId: input.cartId }, include: { product: true } });
    if (items.length === 0) throw new HttpError(400, "Your cart is empty.");

    for (const i of items) {
      if (!i.product.isActive) throw new HttpError(409, `${i.product.name} is no longer available. Please remove it from your cart.`);
      if (i.quantity > i.product.stock) {
        throw new HttpError(409, `Only ${i.product.stock} of ${i.product.name} available. Please update your cart.`);
      }
    }

    const lines = items.map((i) => {
      const unitPrice = effectivePrice(i.product);
      return { i, unitPrice, lineTotal: unitPrice * i.quantity };
    });
    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const status: OrderStatus = input.paymentMethod === "COD" ? "PENDING" : "AWAITING_PAYMENT";

    // reserve stock – conditional update guards against concurrent checkouts
    for (const { i } of lines) {
      const res = await tx.product.updateMany({
        where: { id: i.productId, stock: { gte: i.quantity } },
        data: { stock: { decrement: i.quantity } },
      });
      if (res.count !== 1) throw new HttpError(409, `${i.product.name} just sold out. Please update your cart.`);
    }

    let orderNumber = generateOrderNumber();
    while (await tx.order.findUnique({ where: { orderNumber } })) orderNumber = generateOrderNumber();

    const created = await tx.order.create({
      data: {
        orderNumber,
        userId: input.userId,
        customerName: input.customerName,
        phone: input.phone,
        email: input.email,
        fulfilment: input.fulfilment,
        deliveryLocation: input.fulfilment === "PICKUP" ? "Store pickup – Joska" : input.deliveryLocation,
        deliveryAddress: input.fulfilment === "PICKUP" ? "Collect at BRIEVEWAYS HARDWARE, Joska" : input.deliveryAddress,
        notes: input.notes,
        status,
        paymentMethod: input.paymentMethod,
        paymentStatus: "UNPAID",
        subtotal,
        deliveryFee: 0,
        total: subtotal,
        items: {
          create: lines.map(({ i, unitPrice, lineTotal }) => ({
            productId: i.productId,
            productName: i.product.name,
            sku: i.product.sku,
            unitPrice,
            quantity: i.quantity,
            lineTotal,
          })),
        },
        history: {
          create: [
            {
              status,
              note:
                input.paymentMethod === "COD"
                  ? "Order placed – pay cash on delivery / collection."
                  : "Order placed – awaiting payment.",
              actor: "customer",
            },
          ],
        },
      },
    });

    for (const { i } of lines) {
      const p = await tx.product.findUniqueOrThrow({ where: { id: i.productId }, select: { stock: true } });
      await tx.inventoryTransaction.create({
        data: { productId: i.productId, change: -i.quantity, type: "SALE", reason: `Order ${orderNumber}`, orderId: created.id, balanceAfter: p.stock },
      });
    }

    if (input.paymentMethod === "COD") {
      await tx.payment.create({
        data: { orderId: created.id, method: "COD", provider: "CASH", amount: subtotal, status: "PENDING" },
      });
    }

    await tx.cartItem.deleteMany({ where: { cartId: input.cartId } });
    return created;
  });
  invalidateSearchCache();
  return order;
}

async function addHistory(tx: Prisma.TransactionClient, orderId: string, status: string, note: string, actor: string) {
  await tx.orderStatusHistory.create({ data: { orderId, status, note, actor } });
}

/** Called only after the payment provider confirms success (server-verified). Idempotent. */
export async function markPaymentSuccess(paymentId: string, receipt: string | null, payload: unknown) {
  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId }, include: { order: true } });
    if (payment.status === "SUCCESS") return;
    await tx.payment.update({
      where: { id: paymentId },
      data: { status: "SUCCESS", receiptNumber: receipt, rawPayload: JSON.stringify(payload).slice(0, 8000), resultDesc: "Payment confirmed" },
    });
    const order = payment.order;
    const updates: Prisma.OrderUpdateInput = { paymentStatus: "PAID" };
    if (order.status === "AWAITING_PAYMENT" || order.status === "PENDING") updates.status = "PAYMENT_CONFIRMED";
    await tx.order.update({ where: { id: order.id }, data: updates });
    await addHistory(
      tx,
      order.id,
      (updates.status as string) ?? order.status,
      `${payment.isDemo ? "[DEMO – no real money moved] " : ""}Payment of KES ${payment.amount.toLocaleString()} confirmed via ${payment.method === "MPESA" ? "M-PESA" : "card"}${receipt ? ` (ref ${receipt})` : ""}.`,
      "payment-gateway",
    );
  });
}

export async function markPaymentFailed(paymentId: string, reason: string, payload: unknown) {
  await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUniqueOrThrow({ where: { id: paymentId } });
    if (payment.status !== "PENDING") return;
    await tx.payment.update({
      where: { id: paymentId },
      data: { status: "FAILED", resultDesc: reason.slice(0, 300), rawPayload: JSON.stringify(payload).slice(0, 8000) },
    });
    const order = await tx.order.findUniqueOrThrow({ where: { id: payment.orderId } });
    if (order.paymentStatus !== "PAID") {
      await tx.order.update({ where: { id: order.id }, data: { paymentStatus: "FAILED" } });
      await addHistory(tx, order.id, order.status, `Payment attempt failed: ${reason.slice(0, 200)}`, "payment-gateway");
    }
  });
}

/** Admin status change. Cancelling restores reserved stock exactly once. */
export async function updateOrderStatus(orderId: string, status: OrderStatus, note: string, actor: string) {
  await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
    if (order.status === "CANCELLED" && status !== "CANCELLED") {
      throw new HttpError(409, "Cancelled orders cannot be reopened. Ask the customer to place a new order.");
    }
    if (order.status === status) return;
    await tx.order.update({ where: { id: orderId }, data: { status } });
    if (status === "CANCELLED" && !order.stockRestored) {
      for (const item of order.items) {
        if (!item.productId) continue;
        const p = await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
        await tx.inventoryTransaction.create({
          data: {
            productId: item.productId,
            change: item.quantity,
            type: "ORDER_CANCELLED",
            reason: `Order ${order.orderNumber} cancelled`,
            orderId,
            actor,
            balanceAfter: p.stock,
          },
        });
      }
      await tx.order.update({ where: { id: orderId }, data: { stockRestored: true } });
      await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } });
    }
    await addHistory(tx, orderId, status, note || `Status changed to ${ORDER_STATUS_LABEL[status]}.`, actor);
  });
  invalidateSearchCache();
}
