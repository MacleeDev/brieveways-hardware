import { createHash, randomBytes } from "node:crypto";
import { prisma } from "@/lib/db";
import { handler, json, limit, parseBody } from "@/lib/api";
import { forgotSchema } from "@/lib/validation";
import { sendMail } from "@/lib/mail";

export const POST = handler(async (req: Request) => {
  limit(req, "forgot", 5, 15 * 60_000);
  const { email } = await parseBody(req, forgotSchema);
  const user = await prisma.user.findUnique({ where: { email } });
  if (user && user.isActive) {
    const token = randomBytes(32).toString("base64url");
    await prisma.passwordResetToken.create({
      data: { userId: user.id, tokenHash: createHash("sha256").update(token).digest("hex"), expiresAt: new Date(Date.now() + 60 * 60_000) },
    });
    const base = (process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin).replace(/\/$/, "");
    await sendMail(
      user.email,
      "Reset your BRIEVEWAYS HARDWARE password",
      `Hello ${user.name},\n\nUse the link below to set a new password. It expires in 1 hour.\n\n${base}/account/reset-password?token=${token}\n\nIf you did not request this, you can ignore this email.`,
    );
  }
  // Same response whether or not the account exists.
  return json({ ok: true, message: "If an account exists for that email, a reset link has been sent." });
});
