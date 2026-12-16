import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { registerSchema } from "@/lib/validation";
import { hashPassword, startSession } from "@/lib/auth";

export const POST = handler(async (req: Request) => {
  limit(req, "register", 5, 15 * 60_000);
  const body = await parseBody(req, registerSchema);
  const exists = await prisma.user.findUnique({ where: { email: body.email } });
  if (exists) throw new HttpError(409, "An account with this email already exists. Please sign in.");
  const user = await prisma.user.create({
    data: {
      email: body.email,
      name: body.name,
      passwordHash: await hashPassword(body.password),
      customer: { create: { phone: body.phone } },
    },
  });
  await startSession(user);
  return json({ ok: true, user: { name: user.name, role: user.role } }, 201);
});
