import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { trackSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  limit(req, "track", 20, 10 * 60_000);
  const body = await parseBody(req, trackSchema);
  const order = await prisma.order.findFirst({
    where: { orderNumber: body.orderNumber, phone: body.phone },
    include: { items: true, history: { orderBy: { createdAt: "asc" } } },
  });
  if (!order) throw new HttpError(404, "We couldn't find an order with that order number and phone number.");
  return json({
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    paymentMethod: order.paymentMethod,
    fulfilment: order.fulfilment,
    deliveryLocation: order.deliveryLocation,
    total: order.total,
    createdAt: order.createdAt,
    items: order.items.map((i) => ({ name: i.productName, quantity: i.quantity, lineTotal: i.lineTotal })),
    history: order.history.map((h) => ({ status: h.status, note: h.note, at: h.createdAt })),
  });
});
