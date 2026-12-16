import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireAdmin } from "@/lib/api";
import { orderUpdateSchema } from "@/lib/validation";
import { updateOrderStatus } from "@/lib/orders";
import { refreshMpesaStatus, verifyCard } from "@/lib/payments";

type Ctx = { params: Promise<{ id: string }> };

const schema = orderUpdateSchema.extend({ action: z.enum(["update", "verify"]).default("update") });

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const body = await parseBody(req, schema);
  const order = await prisma.order.findUnique({ where: { id }, include: { payments: { orderBy: { createdAt: "desc" } } } });
  if (!order) throw new HttpError(404, "Order not found.");

  if (body.action === "verify") {
    // Re-check the latest pending gateway payment server-side.
    const p = order.payments.find((x) => x.status === "PENDING" && !x.isDemo);
    if (!p) return json({ ok: true, message: "No pending live gateway payment to verify." });
    if (p.method === "MPESA") await refreshMpesaStatus(p.id);
    if (p.method === "CARD" && p.reference) await verifyCard(p.reference);
    const fresh = await prisma.payment.findUniqueOrThrow({ where: { id: p.id } });
    return json({ ok: true, message: `Gateway status: ${fresh.status}` });
  }

  if (body.deliveryFee != null && body.deliveryFee !== order.deliveryFee) {
    if (order.paymentStatus === "PAID") throw new HttpError(409, "Delivery fee can't change after payment; collect it separately.");
    await prisma.order.update({ where: { id }, data: { deliveryFee: body.deliveryFee, total: order.subtotal + body.deliveryFee } });
    await prisma.orderStatusHistory.create({ data: { orderId: id, status: order.status, note: `Delivery fee set to KES ${body.deliveryFee.toLocaleString()}.`, actor: admin.email } });
  }

  if (body.paymentStatus && body.paymentStatus !== order.paymentStatus) {
    await prisma.$transaction(async (tx) => {
      await tx.order.update({ where: { id }, data: { paymentStatus: body.paymentStatus } });
      if (body.paymentStatus === "PAID") {
        const existing = order.payments.find((p) => p.method === order.paymentMethod && p.status === "PENDING");
        if (existing) await tx.payment.update({ where: { id: existing.id }, data: { status: "SUCCESS", resultDesc: `Manually confirmed by ${admin.email}` } });
        else await tx.payment.create({ data: { orderId: id, method: order.paymentMethod, provider: order.paymentMethod === "COD" ? "CASH" : "MANUAL", amount: order.total, status: "SUCCESS", resultDesc: `Manually confirmed by ${admin.email}` } });
      }
      await tx.orderStatusHistory.create({
        data: { orderId: id, status: order.status, note: `Payment status manually set to ${body.paymentStatus}${body.note ? ` – ${body.note}` : ""}.`, actor: admin.email },
      });
    });
  }

  if (body.status && body.status !== order.status) await updateOrderStatus(id, body.status, body.note, admin.email);
  return json({ ok: true });
});
