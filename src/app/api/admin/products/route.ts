import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireAdmin } from "@/lib/api";
import { productSchema } from "@/lib/validation";
import { slugify } from "@/lib/format";
import { invalidateSearchCache } from "@/lib/search/engine";

export const POST = handler(async (req: Request) => {
  const admin = await requireAdmin();
  const body = await parseBody(req, productSchema);
  if (await prisma.product.findUnique({ where: { sku: body.sku } })) throw new HttpError(409, "That SKU is already in use.");
  let slug = slugify(body.name);
  for (let n = 2; await prisma.product.findUnique({ where: { slug } }); n++) slug = `${slugify(body.name)}-${n}`;
  const { images, specs, ...data } = body;
  const product = await prisma.product.create({
    data: {
      ...data,
      discountPrice: data.discountPrice ?? null,
      slug,
      specs: JSON.stringify(specs),
      images: { create: images.map((img, i) => ({ url: img.url, alt: img.alt || body.name, sortOrder: i + 1 })) },
      inventoryTxns: { create: { change: body.stock, type: "INITIAL", reason: "Product created", actor: admin.email, balanceAfter: body.stock } },
    },
  });
  invalidateSearchCache();
  return json(product, 201);
});
