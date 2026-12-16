import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireAdmin } from "@/lib/api";
import { categorySchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
import { invalidateSearchCache } from "@/lib/search/engine";

export const POST = handler(async (req: Request) => {
  await requireAdmin();
  const body = await parseBody(req, categorySchema);
  const slug = slugify(body.name);
  if (await prisma.category.findFirst({ where: { OR: [{ slug }, { name: body.name }] } })) throw new HttpError(409, "A category with that name already exists.");
  const c = await prisma.category.create({ data: { ...body, slug } });
  invalidateSearchCache();
  return json(c, 201);
});
