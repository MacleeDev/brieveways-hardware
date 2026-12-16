import { prisma } from "@/lib/db";
import { handler, json, limit, parseBody } from "@/lib/api";
import { contactSchema } from "@/lib/validation";

export const POST = handler(async (req: Request) => {
  limit(req, "contact", 5, 10 * 60_000);
  const body = await parseBody(req, contactSchema);
  await prisma.contactMessage.create({ data: body });
  return json({ ok: true }, 201);
});
