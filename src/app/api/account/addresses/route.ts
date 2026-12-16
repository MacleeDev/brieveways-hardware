import { prisma } from "@/lib/db";
import { handler, json, limit, parseBody, requireUser } from "@/lib/api";
import { addressSchema } from "@/lib/validation";

export const GET = handler(async () => {
  const me = await requireUser();
  return json(await prisma.address.findMany({ where: { userId: me.id }, orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }] }));
});

export const POST = handler(async (req: Request) => {
  limit(req, "address", 30, 10 * 60_000);
  const me = await requireUser();
  const body = await parseBody(req, addressSchema);
  const count = await prisma.address.count({ where: { userId: me.id } });
  const isDefault = body.isDefault || count === 0;
  const addr = await prisma.$transaction(async (tx) => {
    if (isDefault) await tx.address.updateMany({ where: { userId: me.id }, data: { isDefault: false } });
    return tx.address.create({ data: { ...body, isDefault, userId: me.id } });
  });
  return json(addr, 201);
});
