import { z } from "zod";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { kenyanPhone } from "@/lib/validation";
import { canAccessOrder } from "@/lib/order-access";
import { initiateMpesa } from "@/lib/payments";

const schema = z.object({ orderNumber: z.string().max(30), phone: kenyanPhone, t: z.string().max(64).optional() });

export const POST = handler(async (req: Request) => {
  limit(req, "mpesa-init", 6, 10 * 60_000);
  const body = await parseBody(req, schema);
  const order = await prisma.order.findUnique({ where: { orderNumber: body.orderNumber } });
  if (!order || !(await canAccessOrder(order, body.t))) throw new HttpError(404, "Order not found.");
  try {
    return json(await initiateMpesa(order.orderNumber, body.phone));
  } catch (e) {
    if (e instanceof HttpError) throw e;
    console.error("[mpesa] initiate failed", e);
    throw new HttpError(502, "We couldn't reach M-PESA right now. Please try again in a moment or choose another payment method.");
  }
});
