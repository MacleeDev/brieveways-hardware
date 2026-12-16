import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireAdmin } from "@/lib/api";
import { inventorySchema } from "@/lib/validation";
import { invalidateSearchCache } from "@/lib/search/engine";

export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, inventorySchema);
  const result = await prisma.$transaction(async (tx) => {
    const p = await tx.product.findUnique({ where: { id: body.productId } });
    if (!p) throw new HttpError(404, "Product not found.");
    if (p.stock + body.change < 0) throw new HttpError(400, `Stock cannot go below zero (current: ${p.stock}).`);
    const updated = await tx.product.update({ where: { id: p.id }, data: { stock: { increment: body.change } } });
    await tx.inventoryTransaction.create({ data: { productId: p.id, change: body.change, type: body.type, reason: body.reason, actor: admin.email, balanceAfter: updated.stock } });
    return updated;
  });
  invalidateSearchCache();
  return json({ ok: true, stock: result.stock });
});
