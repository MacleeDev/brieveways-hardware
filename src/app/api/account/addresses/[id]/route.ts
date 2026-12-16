import { prisma } from "@/lib/db";
import { handler, HttpError, json, parseBody, requireUser } from "@/lib/api";
import { addressSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ id: string }> };

async function own(id: string, userId: string) {
  const a = await prisma.address.findUnique({ where: { id } });
  if (!a || a.userId !== userId) throw new HttpError(404, "Address not found.");
  return a;
}

export const PATCH = handler(async (req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  await own(id, me.id);
  const body = await parseBody(req, addressSchema);
  const addr = await prisma.$transaction(async (tx) => {
    if (body.isDefault) await tx.address.updateMany({ where: { userId: me.id }, data: { isDefault: false } });
    return tx.address.update({ where: { id }, data: body });
  });
  return json(addr);
});

export const DELETE = handler(async (_req: Request, { params }: Ctx) => {
  const me = await requireUser();
  const { id } = await params;
  const a = await own(id, me.id);
  await prisma.address.delete({ where: { id } });
  if (a.isDefault) {
    const next = await prisma.address.findFirst({ where: { userId: me.id }, orderBy: { createdAt: "asc" } });
    if (next) await prisma.address.update({ where: { id: next.id }, data: { isDefault: true } });
  }
  return json({ ok: true });
});
