import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { canAccessOrder } from "@/lib/order-access";
import { initiateCard } from "@/lib/payments";

const schema = z.object({ orderNumber: z.string().max(30), t: z.string().max(64).optional() });

export const POST = handler(async (req: Request) => {
  limit(req, "card-init", 6, 10 * 60_000);
  const body = await parseBody(req, schema);
  const order = await prisma.order.findUnique({ where: { orderNumber: body.orderNumber } });
  if (!order || !(await canAccessOrder(order, body.t))) throw new HttpError(404, "Order not found.");
  try {
    return json(await initiateCard(order.orderNumber));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    console.error("[card] initiate failed", e);
    throw new HttpError(502, "The card payment gateway is unavailable right now. Please try again or choose another method.");
  }
});
