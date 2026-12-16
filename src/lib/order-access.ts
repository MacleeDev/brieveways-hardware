import "server-only";
import { getCurrentUser } from "./auth";
import { verifyOrderAccessToken } from "./orders";

/** A visitor may view/pay an order if they hold its signed token, own it, or are an admin. */
export async function canAccessOrder(order: { orderNumber: string; userId: string | null }, token?: string | null) {
  if (verifyOrderAccessToken(order.orderNumber, token)) return true;
  const user = await getCurrentUser();
  if (!user) return false;
  return user.role === "ADMIN" || (!!order.userId && order.userId === user.id);
}
