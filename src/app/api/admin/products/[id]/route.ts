import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireAdmin } from "@/lib/api";
import { productSchema } from "@/lib/validation";
import { invalidateSearchCache } from "@/lib/search/engine";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const admin = await requireAdmin();
  const { id } = await params;
  const body = await parseBody(req, productSchema);
  const existing = await prisma.product.findUnique({ where: { id } });
  if (!existing) throw new HttpError(404, "Product not found.");
  const clash = await prisma.product.findUnique({ where: { sku: body.sku } });
  if (clash && clash.id !== id) throw new HttpError(409, "That SKU is already used by another product.");
  const { images, specs, ...data } = body;
  await prisma.$transaction(async (tx) => {
    await tx.product.update({ where: { id }, data: { ...data, discountPrice: data.discountPrice ?? null, specs: JSON.stringify(specs) } });
    await tx.productImage.deleteMany({ where: { productId: id } });
    if (images.length) await tx.productImage.createMany({ data: images.map((img, i) => ({ productId: id, url: img.url, alt: img.alt || body.name, sortOrder: i + 1 })) });
    if (body.stock !== existing.stock) {
      await tx.inventoryTransaction.create({
        data: { productId: id, change: body.stock - existing.stock, type: "ADJUSTMENT", reason: "Edited in product form", actor: admin.email, balanceAfter: body.stock },
      });
    }
  });
  invalidateSearchCache();
  return json({ ok: true });
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  const used = await prisma.orderItem.count({ where: { productId: id } });
  if (used > 0) {
    // keep order history intact: archive instead of hard delete
    await prisma.product.update({ where: { id }, data: { isActive: false } });
    invalidateSearchCache();
    return json({ ok: true, archived: true, message: "Product has order history, so it was archived (hidden from the store) instead of deleted." });
  }
  await prisma.product.delete({ where: { id } });
  invalidateSearchCache();
  return json({ ok: true, archived: false });
});
