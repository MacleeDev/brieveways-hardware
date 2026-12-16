import { prisma } from "@/lib/db";
import { handler, HttpError, json, limit, parseBody } from "@/lib/api";
import { chatSchema } from "@/lib/validation";
import { getSettings } from "@/lib/settings";
import { aiConfigured, runAssistant } from "@/lib/ai/assistant";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Public widget configuration (no secrets). */
export const GET = handler(async () => {
  const s = await getSettings();
  return json({
    enabled: s.aiEnabled === "true",
    welcome: s.aiWelcomeMessage,
    suggestions: s.aiSuggestedQuestions.split("\n").map((x) => x.trim()).filter(Boolean).slice(0, 8),
    mode: aiConfigured() ? "ai" : "smart-search",
  });
});

export const POST = handler(async (req: Request) => {
  limit(req, "chat", 20, 60_000);
  const s = await getSettings();
  if (s.aiEnabled !== "true") throw new HttpError(503, "The shopping assistant is currently switched off.");
  const body = await parseBody(req, chatSchema);
  const last = body.messages[body.messages.length - 1];
  if (last.role !== "user" || !last.content.trim()) throw new HttpError(400, "Message is empty.");

  const user = await getCurrentUser();
  let session = body.sessionId ? await prisma.chatSession.findUnique({ where: { id: body.sessionId } }) : null;
  if (!session) session = await prisma.chatSession.create({ data: { userId: user?.id } });

  const result = await runAssistant(body.messages, session.id);

  await prisma.$transaction([
    prisma.chatMessage.create({ data: { sessionId: session.id, role: "user", content: last.content.slice(0, 2000) } }),
    prisma.chatMessage.create({ data: { sessionId: session.id, role: "assistant", content: result.reply.slice(0, 4000), mode: result.mode } }),
    prisma.chatSession.update({
      where: { id: session.id },
      data: { messageCount: { increment: 2 }, lastActiveAt: new Date(), ...(result.mode === "fallback" ? { fallbackCount: { increment: 1 } } : {}) },
    }),
  ]);

  return json({ sessionId: session.id, ...result });
});
