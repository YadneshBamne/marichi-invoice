import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { notifications } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { Empty, PageHead, Pill } from "@/components/ui/cards";
import { Panel } from "@/components/ui/page";

export const metadata = { title: "Notifications" };

export default async function Inbox() {
  const u = await requireUser();
  const rows = await db.select().from(notifications).where(and(eq(notifications.userId, u.id), eq(notifications.channel, "email"))).orderBy(desc(notifications.createdAt)).limit(100);
  return (
    <>
      <PageHead title="Notifications" sub="Everything we have sent you, newest first.">
        <Link className="btn btn-ghost btn-sm" href="/settings/notifications">Preferences</Link>
      </PageHead>
      {rows.length === 0 ? <Panel title="Inbox"><Empty>Nothing yet. Offers, payouts and payment reminders will appear here.</Empty></Panel> : (
        <Panel title="Inbox" sub={`${rows.length} message${rows.length === 1 ? "" : "s"}`}>
          <ul className="rows">
            {rows.map((n, i) => (
              <li key={n.id} data-reveal="row" style={{ "--i": Math.min(i, 12) } as React.CSSProperties} className="py-5">
                <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-1">
                  <b className="text-[16px] font-semibold">{n.subject ?? n.template.replaceAll("_", " ")}</b>
                  <span className="flex items-center gap-3">
                    {n.critical && <Pill tone="warn">Important</Pill>}
                    <time className="t-label font-normal text-faint">{n.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
                  </span>
                </div>
                <p className="mt-2 max-w-[68ch] whitespace-pre-line text-muted">{n.body}</p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
