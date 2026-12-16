import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody, requireUser } from "@/lib/api";
import { reviewSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  limit(req, "review", 5, 10 * 60_000);
  const me = await requireUser();
  const body = await parseBody(req, reviewSchema);
  const product = await prisma.product.findUnique({ where: { id: body.productId } });
  if (!product) throw new HttpError(404, "Product not found.");
  // "Verified purchase" only when the customer has a paid or delivered order containing this product.
  const purchased = await prisma.orderItem.findFirst({
    where: {
      productId: body.productId,
      order: { userId: me.id, OR: [{ paymentStatus: "PAID" }, { status: "DELIVERED" }] },
    },
  });
  const review = await prisma.review.upsert({
    where: { productId_userId: { productId: body.productId, userId: me.id } },
    update: { rating: body.rating, title: body.title, body: body.body, verified: !!purchased },
    create: { productId: body.productId, userId: me.id, rating: body.rating, title: body.title, body: body.body, verified: !!purchased },
  });
  return json(review, 201);
});
