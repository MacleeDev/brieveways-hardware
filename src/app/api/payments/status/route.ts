import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit } from "@/lib/api";
import { canAccessOrder } from "@/lib/order-access";
import { refreshMpesaStatus } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** Polled by the payment page for the order's latest payment state. */
export const GET = handler(async (req: Request) => {
  limit(req, "pay-status", 120, 60_000);
  const url = new URL(req.url);
  const orderNumber = url.searchParams.get("order") ?? "";
  const order = await prisma.order.findUnique({ where: { orderNumber } });
  if (!order || !(await canAccessOrder(order, url.searchParams.get("t")))) throw new HttpError(404, "Order not found.");
  let payment = await prisma.payment.findFirst({ where: { orderId: order.id }, orderBy: { createdAt: "desc" } });
  if (payment && payment.method === "MPESA" && payment.status === "PENDING") {
    await refreshMpesaStatus(payment.id);
    payment = await prisma.payment.findUnique({ where: { id: payment.id } });
  }
  const fresh = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
  return json({
    orderStatus: fresh.status,
    paymentStatus: fresh.paymentStatus,
    payment: payment && {
      id: payment.id,
      method: payment.method,
      status: payment.status,
      isDemo: payment.isDemo,
      receipt: payment.receiptNumber,
      message: payment.resultDesc,
    },
  });
});
