import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { loginSchema } from "@/lib/validation";
import { startSession, verifyPassword } from "@/lib/auth";

// A real hash so failed lookups take as long as real ones (prevents user enumeration by timing).
let dummy: string | null = null;
const dummyHash = () => (dummy ??= bcrypt.hashSync("not-a-real-password", 12));

export const POST = handler(async (req: Request) => {
  limit(req, "login", 10, 15 * 60_000);
  const body = await parseBody(req, loginSchema);
  const user = await prisma.user.findUnique({ where: { email: body.email } });
  const ok = await verifyPassword(body.password, user?.passwordHash ?? dummyHash());
  if (!user || !ok || !user.isActive) throw new HttpError(401, "Incorrect email or password.");
  await startSession(user);
  return json({ ok: true, user: { name: user.name, role: user.role } });
});
