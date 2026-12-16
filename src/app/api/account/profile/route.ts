import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody, requireUser } from "@/lib/api";
import { profileSchema } from "@/lib/validation";
import { hashPassword, startSession, verifyPassword } from "@/lib/auth";

export const PATCH = handler(async (req: Request) => {
  limit(req, "profile", 20, 10 * 60_000);
  const me = await requireUser();
  const body = await parseBody(req, profileSchema);
  const user = await prisma.user.findUniqueOrThrow({ where: { id: me.id } });
  let passwordHash: string | undefined;
  if (body.newPassword) {
    if (!body.currentPassword || !(await verifyPassword(body.currentPassword, user.passwordHash))) {
      throw new HttpError(400, "Your current password is incorrect.");
    }
    passwordHash = await hashPassword(body.newPassword);
  }
  const updated = await prisma.user.update({
    where: { id: me.id },
    data: {
      name: body.name,
      ...(passwordHash ? { passwordHash, sessionVersion: { increment: 1 } } : {}),
      customer: { upsert: { create: { phone: body.phone }, update: { phone: body.phone ?? null } } },
    },
  });
  if (passwordHash) await startSession(updated); // keep this device signed in, sign out others
  return json({ ok: true });
});
