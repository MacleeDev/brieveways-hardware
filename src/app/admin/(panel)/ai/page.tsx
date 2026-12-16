import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { aiConfigured } from "@/lib/ai/assistant";
import { formatDate } from "@/lib/format";
import { Card, PageHeader, StatTile } from "@/components/admin/ui";
import { BarList } from "@/components/admin/Charts";
import { SettingsForm } from "@/components/admin/SettingsForm";

export const metadata = { title: "AI assistant" };

export default async function AiAdmin() {
  const since = new Date(Date.now() - 30 * 864e5);
  const [s, sessions, userMsgs, fallbackMsgs, recent, logs, interest] = await Promise.all([
    getSettings(),
    prisma.chatSession.count({ where: { startedAt: { gte: since } } }),
    prisma.chatMessage.count({ where: { role: "user", createdAt: { gte: since } } }),
    prisma.chatMessage.count({ where: { role: "assistant", mode: "fallback", createdAt: { gte: since } } }),
    prisma.searchLog.findMany({ orderBy: { createdAt: "desc" }, take: 20 }),
    prisma.searchLog.findMany({ where: { createdAt: { gte: since } }, select: { query: true, resultsCount: true } }),
    prisma.productInterest.groupBy({ by: ["productId"], where: { createdAt: { gte: since } }, _count: { _all: true }, orderBy: { _count: { productId: "desc" } }, take: 10 }),
  ]);
  const names = new Map((await prisma.product.findMany({ where: { id: { in: interest.map((i) => i.productId) } }, select: { id: true, name: true } })).map((p) => [p.id, p.name]));
  const tally = (rows: { query: string }[]) => {
    const m = new Map<string, number>();
    for (const r of rows) { const k = r.query.trim().toLowerCase(); m.set(k, (m.get(k) ?? 0) + 1); }
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([label, value]) => ({ label, value }));
  };
  const top = tally(logs);
  const zero = tally(logs.filter((l) => l.resultsCount === 0));
  const configured = aiConfigured();

  return (
    <>
      <PageHeader title="AI shopping assistant" subtitle="Brieveways AI Assistant answers from your live catalogue only. Statistics cover the last 30 days." />
      <div className="mb-6 rounded-xl border border-char/10 bg-white p-5 text-sm">
        <p className="font-semibold">
          AI service: {configured ? <span className="text-ok">● Connected (key set on server)</span> : <span className="text-amber-700">○ No API key — running in smart-search mode</span>}
        </p>
        <p className="mt-1 text-steel">
          Model: <code>{process.env.AI_MODEL || "claude-opus-5-5"}</code>. Configure <code>ANTHROPIC_API_KEY</code> and optionally <code>AI_MODEL</code> in the server environment. The key is never sent to the browser or shown here.
          {!configured && " Without a key the chat still works: it uses the store's smart search to find real products, track orders and answer store questions."}
        </p>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Chat sessions" value={sessions} />
        <StatTile label="Customer messages" value={userMsgs} />
        <StatTile label="Smart-search replies" value={fallbackMsgs} hint="Answered without the AI model" />
        <StatTile label="Searches logged" value={logs.length} hint="Search bar, shop and chat" />
      </div>
      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card title="Most searched"><div className="p-5"><BarList data={top} valueLabel="Searches" /></div></Card>
        <Card title="Searches with no results"><div className="p-5"><BarList data={zero} valueLabel="Searches" /><p className="mt-3 text-xs text-steel">Consider stocking these or adding them as category terms.</p></div></Card>
        <Card title="Frequently requested products"><div className="p-5"><BarList data={interest.map((i) => ({ label: names.get(i.productId) ?? "Removed product", value: i._count._all }))} valueLabel="Requests" /></div></Card>
      </div>
      <Card title="Recent customer queries" className="mb-6">
        <table className="w-full text-sm">
          <tbody className="divide-y divide-char/5">
            {recent.length === 0 && <tr><td className="px-5 py-8 text-center text-steel">No queries yet.</td></tr>}
            {recent.map((r) => (
              <tr key={r.id}>
                <td className="px-5 py-2">{r.query}</td>
                <td className="px-5 py-2 text-xs text-steel">{r.source.replace("_", " ").toLowerCase()}</td>
                <td className="px-5 py-2 text-xs text-steel">{r.detectedCategory ?? "—"}</td>
                <td className={`px-5 py-2 text-right tabular-nums ${r.resultsCount === 0 ? "text-bad" : ""}`}>{r.resultsCount} results</td>
                <td className="px-5 py-2 text-right text-xs text-steel">{formatDate(r.createdAt, true)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <SettingsForm
        values={{ aiEnabled: s.aiEnabled, aiWelcomeMessage: s.aiWelcomeMessage, aiSuggestedQuestions: s.aiSuggestedQuestions }}
        sections={[{
          title: "Assistant settings",
          fields: [
            { key: "aiEnabled", label: "Show the chat assistant on the store", type: "toggle", hint: "Turning it off hides the chat button. Normal search keeps working." },
            { key: "aiWelcomeMessage", label: "Welcome message", type: "textarea" },
            { key: "aiSuggestedQuestions", label: "Suggested questions (one per line)", type: "textarea" },
          ],
        }]}
      />
    </>
  );
}
