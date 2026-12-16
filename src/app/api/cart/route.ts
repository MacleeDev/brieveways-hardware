import { handler, json, limit, parseBody } from "@/lib/api";
import { addToCart, getCartView, resolveCart, setCartQuantity } from "@/lib/cart";
import { cartAddSchema, cartUpdateSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export const GET = handler(async () => json(await getCartView(await resolveCart(false))));

export const POST = handler(async (req: Request) => {
  limit(req, "cart", 60, 60_000);
  const body = await parseBody(req, cartAddSchema);
  const cartId = (await resolveCart(true))!;
  await addToCart(cartId, body.productId, body.quantity);
  return json(await getCartView(cartId));
});

export const PATCH = handler(async (req: Request) => {
  limit(req, "cart", 60, 60_000);
  const body = await parseBody(req, cartUpdateSchema);
  const cartId = await resolveCart(false);
  if (cartId) await setCartQuantity(cartId, body.productId, body.quantity);
  return json(await getCartView(cartId));
});
