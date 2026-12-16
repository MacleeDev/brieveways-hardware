import { prisma } from "@/lib/db";
import { handler, json, requireAdmin } from "@/lib/api";

export const PATCH = handler(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  await requireAdmin();
  const { id } = await params;
  const m = await prisma.contactMessage.findUniqueOrThrow({ where: { id } });
  await prisma.contactMessage.update({ where: { id }, data: { handled: !m.handled } });
  return json({ ok: true });
});
