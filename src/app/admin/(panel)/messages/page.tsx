import { prisma } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { Card, PageHeader } from "@/components/admin/ui";
import { ToggleHandled } from "@/components/admin/ToggleHandled";

export const metadata = { title: "Messages" };

export default async function Messages() {
  const [msgs, subs] = await Promise.all([prisma.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 }), prisma.newsletterSubscriber.count()]);
  return (
    <>
      <PageHeader title="Messages" subtitle={`Contact form messages · ${subs} newsletter subscriber${subs === 1 ? "" : "s"}`} />
      <Card>
        <ul className="divide-y divide-char/5">
          {msgs.length === 0 && <li className="px-5 py-10 text-center text-sm text-steel">No messages yet.</li>}
          {msgs.map((m) => (
            <li key={m.id} className={`px-5 py-4 text-sm ${m.handled ? "opacity-60" : ""}`}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="font-semibold">{m.subject || "(no subject)"} <span className="font-normal text-steel">— {m.name}</span></p>
                  <p className="text-xs text-steel"><a href={`mailto:${m.email}`} className="hover:text-brand">{m.email}</a>{m.phone && ` · ${m.phone}`} · {formatDate(m.createdAt, true)}</p>
                </div>
                <ToggleHandled id={m.id} handled={m.handled} />
              </div>
              <p className="mt-2 whitespace-pre-line text-char/80">{m.message}</p>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
