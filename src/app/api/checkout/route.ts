import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { checkoutSchema } from "@/lib/validation";
import { resolveCart } from "@/lib/cart";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { createOrder, orderAccessToken } from "@/lib/orders";
import { sendMail } from "@/lib/mail";
import { formatKES } from "@/lib/format";

export const POST = handler(async (req: Request) => {
  limit(req, "checkout", 10, 10 * 60_000);
  const body = await parseBody(req, checkoutSchema);
  const [user, s] = await Promise.all([getCurrentUser(), getSettings()]);

  if (!user && s.allowGuestCheckout !== "true") throw new HttpError(401, "Please sign in or create an account to check out.");
  const enabled = { MPESA: s.mpesaEnabled === "true", CARD: s.cardEnabled === "true", COD: s.codEnabled === "true" };
  if (!enabled[body.paymentMethod]) throw new HttpError(400, "That payment method is not currently available.");

  const cartId = await resolveCart(false);
  if (!cartId) throw new HttpError(400, "Your cart is empty.");

  const order = await createOrder({
    cartId,
    userId: user?.id ?? null,
    customerName: body.customerName,
    phone: body.phone,
    email: body.email,
    fulfilment: body.fulfilment,
    deliveryLocation: body.deliveryLocation,
    deliveryAddress: body.deliveryAddress,
    notes: body.notes,
    paymentMethod: body.paymentMethod,
  });

  if (user && body.saveAddress && body.fulfilment === "DELIVERY") {
    const count = await prisma.address.count({ where: { userId: user.id } });
    await prisma.address.create({
      data: {
        userId: user.id,
        label: count ? "Saved" : "Home",
        fullName: body.customerName,
        phone: body.phone,
        location: body.deliveryLocation,
        address: body.deliveryAddress,
        isDefault: count === 0,
      },
    });
  }

  const token = orderAccessToken(order.orderNumber);
  const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
  await sendMail(
    order.email,
    `Order ${order.orderNumber} received – BRIEVEWAYS HARDWARE`,
    `Hello ${order.customerName},\n\nThank you for your order ${order.orderNumber} (${formatKES(order.total)}).\nView your order: ${base}/order/${order.orderNumber}?t=${token}\nTrack it any time at ${base}/track using your order number and phone.\n\nBRIEVEWAYS HARDWARE, Joska`,
  );

  return json({ orderNumber: order.orderNumber, token, paymentMethod: order.paymentMethod }, 201);
});
