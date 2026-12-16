import { prisma } from "@/lib/db";
import { handler, json, limit, parseBody } from "@/lib/api";
import { newsletterSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  limit(req, "newsletter", 5, 10 * 60_000);
  const { email } = await parseBody(req, newsletterSchema);
  await prisma.newsletterSubscriber.upsert({ where: { email }, update: {}, create: { email } });
  return json({ ok: true });
});
