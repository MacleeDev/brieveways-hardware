import "server-only";
import { cookies } from "next/headers";
import { prisma } from "./db";
import { availabilityOf, effectivePrice } from "./format";
import { getCurrentUser } from "./auth";
import { HttpError } from "./api";

export const CART_COOKIE = "bw_cart";

export type CartLine = {
  productId: string;
  name: string;
  slug: string;
  sku: string;
  image: string | null;
  unit: string;
  unitPrice: number;
  originalPrice: number;
  quantity: number;
  stock: number;
  lineTotal: number;
  availability: ReturnType<typeof availabilityOf>;
  problem?: string;
};

export type CartView = { id: string | null; items: CartLine[]; itemCount: number; subtotal: number; hasProblems: boolean };

/** Finds the active cart: the user's cart if signed in (merging any guest cart), else the cookie cart. */
export async function resolveCart(create: boolean): Promise<string | null> {
  const user = await getCurrentUser();
  const jar = await cookies();
  const guestId = jar.get(CART_COOKIE)?.value;

  if (user) {
    let cart = await prisma.cart.findUnique({ where: { userId: user.id } });
    if (!cart && (create || guestId)) cart = await prisma.cart.create({ data: { userId: user.id } });
    if (cart && guestId && guestId !== cart.id) {
      await mergeCarts(guestId, cart.id);
      jar.delete(CART_COOKIE);
    }
    return cart?.id ?? null;
  }

  if (guestId) {
    const cart = await prisma.cart.findUnique({ where: { id: guestId } });
    if (cart && !cart.userId) return cart.id;
  }
  if (!create) return null;
  const cart = await prisma.cart.create({ data: {} });
  jar.set(CART_COOKIE, cart.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return cart.id;
}

async function mergeCarts(fromId: string, toId: string) {
  const from = await prisma.cart.findUnique({ where: { id: fromId }, include: { items: { include: { product: true } } } });
  if (!from || from.userId) return;
  for (const item of from.items) {
    const existing = await prisma.cartItem.findUnique({ where: { cartId_productId: { cartId: toId, productId: item.productId } } });
    const qty = Math.min((existing?.quantity ?? 0) + item.quantity, Math.max(item.product.stock, 1));
    await prisma.cartItem.upsert({
      where: { cartId_productId: { cartId: toId, productId: item.productId } },
      update: { quantity: qty },
      create: { cartId: toId, productId: item.productId, quantity: qty },
    });
  }
  await prisma.cart.delete({ where: { id: fromId } });
}

export async function getCartView(cartId: string | null): Promise<CartView> {
  if (!cartId) return { id: null, items: [], itemCount: 0, subtotal: 0, hasProblems: false };
  const items = await prisma.cartItem.findMany({
    where: { cartId },
    include: { product: { include: { images: { orderBy: { sortOrder: "asc" }, take: 1 } } } },
    orderBy: { addedAt: "asc" },
  });
  const lines: CartLine[] = items.map((i) => {
    const p = i.product;
    const unitPrice = effectivePrice(p);
    let problem: string | undefined;
    if (!p.isActive) problem = "This product is no longer available.";
    else if (p.stock <= 0) problem = "Out of stock.";
    else if (i.quantity > p.stock) problem = `Only ${p.stock} available.`;
    return {
      productId: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      image: p.images[0]?.url ?? null,
      unit: p.unit,
      unitPrice,
      originalPrice: p.price,
      quantity: i.quantity,
      stock: p.stock,
      lineTotal: unitPrice * i.quantity,
      availability: availabilityOf(p),
      problem,
    };
  });
  return {
    id: cartId,
    items: lines,
    itemCount: lines.reduce((s, l) => s + l.quantity, 0),
    subtotal: lines.reduce((s, l) => s + l.lineTotal, 0),
    hasProblems: lines.some((l) => !!l.problem),
  };
}

export async function addToCart(cartId: string, productId: string, quantity: number) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product || !product.isActive) throw new HttpError(404, "Product not found.");
  if (product.stock <= 0) throw new HttpError(409, `${product.name} is currently out of stock.`);
  const existing = await prisma.cartItem.findUnique({ where: { cartId_productId: { cartId, productId } } });
  const desired = (existing?.quantity ?? 0) + quantity;
  if (desired > product.stock) {
    throw new HttpError(409, `Only ${product.stock} ${product.stock === 1 ? "unit is" : "units are"} available for ${product.name}.`);
  }
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId, productId } },
    update: { quantity: desired },
    create: { cartId, productId, quantity: desired },
  });
}

export async function setCartQuantity(cartId: string, productId: string, quantity: number) {
  if (quantity <= 0) {
    await prisma.cartItem.deleteMany({ where: { cartId, productId } });
    return;
  }
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw new HttpError(404, "Product not found.");
  if (quantity > product.stock) throw new HttpError(409, `Only ${product.stock} available for ${product.name}.`);
  await prisma.cartItem.update({ where: { cartId_productId: { cartId, productId } }, data: { quantity } });
}
