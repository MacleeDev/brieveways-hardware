import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireAdmin } from "@/lib/api";
import { categorySchema } from "@/lib/validation";
import { invalidateSearchCache } from "@/lib/search/engine";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  const body = await parseBody(req, categorySchema);
  const c = await prisma.category.update({ where: { id }, data: body }); // slug stays stable for SEO
  invalidateSearchCache();
  return json(c);
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  await requireAdmin();
  const { id } = await params;
  const n = await prisma.product.count({ where: { categoryId: id } });
  if (n > 0) throw new HttpError(409, `This category still has ${n} product(s). Move them to another category first.`);
  await prisma.category.delete({ where: { id } });
  invalidateSearchCache();
  return json({ ok: true });
});
