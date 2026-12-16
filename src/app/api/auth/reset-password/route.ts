import { createHash } from "node:crypto";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { resetSchema } from "@/lib/validation";
import { hashPassword } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  limit(req, "reset", 10, 15 * 60_000);
  const body = await parseBody(req, resetSchema);
  const tokenHash = createHash("sha256").update(body.token).digest("hex");
  const rec = await prisma.passwordResetToken.findUnique({ where: { tokenHash } });
  if (!rec || rec.usedAt || rec.expiresAt < new Date()) throw new HttpError(400, "This reset link is invalid or has expired. Please request a new one.");
  await prisma.$transaction([
    prisma.user.update({
      where: { id: rec.userId },
      data: { passwordHash: await hashPassword(body.password), sessionVersion: { increment: 1 } }, // signs out other devices
    }),
    prisma.passwordResetToken.update({ where: { id: rec.id }, data: { usedAt: new Date() } }),
  ]);
  return json({ ok: true });
});
