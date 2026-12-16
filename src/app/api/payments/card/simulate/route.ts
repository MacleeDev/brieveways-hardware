import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { canAccessOrder } from "@/lib/order-access";
import { simulateCard } from "@/lib/payments";

const schema = z.object({ reference: z.string().max(80), approve: z.boolean(), t: z.string().max(64).optional() });

/** SANDBOX ONLY – disabled automatically when live card payments are configured. */
export const POST = handler(async (req: Request) => {
  limit(req, "card-sim", 20, 10 * 60_000);
  const body = await parseBody(req, schema);
  const payment = await prisma.payment.findUnique({ where: { reference: body.reference }, include: { order: true } });
  if (!payment || !(await canAccessOrder(payment.order, body.t))) throw new HttpError(404, "Payment not found.");
  const p = await simulateCard(body.reference, body.approve);
  return json({ status: p.status, orderNumber: p.order.orderNumber });
});
