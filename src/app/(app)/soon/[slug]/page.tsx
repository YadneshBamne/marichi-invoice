import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db/client";
import { requireUser } from "@/server/rbac";
import { openTicket } from "@/server/support/service";
import { Icon } from "@/components/ui/icons";
import { Notice, PageHead, Panel, StatusDot } from "@/components/ui/page";
import { ROADMAP, roadmapItem } from "@/lib/roadmap";

const STAGES = ["Planned", "In design", "Beta", "Available"];
const CUSTOMER = ["seller", "buyer", "financier"];

async function requestAccess(fd: FormData) {
  "use server";
  const u = await requireUser(CUSTOMER as never);
  const p = roadmapItem(z.string().parse(fd.get("slug")));
  if (!p) return;
  await openTicket(db, u, { kind: "query", subject: `Early access: ${p.title}`, description: `Please add us to the early-access list for ${p.title} (Phase ${p.phase}).` });
  redirect(`/soon/${p.slug}?sent=1`);
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const p = roadmapItem((await params).slug);
  return { title: p ? `${p.title} (coming soon)` : "Coming soon" };
}

export default async function Soon({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ sent?: string }> }) {
  const sent = (await searchParams).sent === "1";
  const u = await requireUser();
  const p = roadmapItem((await params).slug);
  if (!p) notFound();
  const others = ROADMAP.filter((x) => x.slug !== p.slug && x.roles.includes(u.role as never)).slice(0, 3);

  return (
    <>
      <PageHead title={p.title} eyebrow={<span className="inline-flex items-center gap-2"><Icon name={p.icon} className="h-4 w-4" />Phase {p.phase} · Planned</span>}
        sub={<>{p.summary}<span className="mt-3 block text-[14px] text-faint">This module is not available yet. Nothing on this page is active, and no dates are committed.</span></>} />

      <Panel title="What it will include" sub="The planned scope">
        <ul className="rows max-w-3xl">
          {p.bullets.map((b, i) => (
            <li key={b} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="flex items-start gap-3 py-3.5"><Icon name="check" className="mt-1 h-4 w-4 shrink-0" />{b}</li>
          ))}
        </ul>
      </Panel>

      <Panel title="Status" sub="Where it is today">
        <ol className="rows max-w-3xl">
          {STAGES.map((s, n) => (
            <li key={s} className="py-3.5"><StatusDot tone={n === 0 ? "done" : "none"}><span className={n === 0 ? "font-semibold" : "text-muted"}>{s}</span></StatusDot></li>
          ))}
        </ol>
        {sent && <div role="status" className="anim-pop mt-6 max-w-3xl"><Notice tone="good">Thanks. We have added you to the early-access list and will be in touch.</Notice></div>}
        {CUSTOMER.includes(u.role) && !sent ? (
          <form action={requestAccess} className="mt-8 max-w-3xl">
            <input type="hidden" name="slug" value={p.slug} />
            <button className="btn btn-primary">Request early access</button>
            <p className="mt-3 text-[13px] text-muted">Opens a support request so our team can follow up when it is ready.</p>
          </form>
        ) : !sent && <p className="mt-8 max-w-3xl text-[13px] text-muted">Roadmap item. Customers can request early access from this page.</p>}
      </Panel>

      {others.length > 0 && (
        <Panel title="Also on the roadmap" sub="Other planned modules">
          <ul className="rows">
            {others.map((o, i) => (
              <li key={o.slug} data-reveal="row" style={{ "--i": i } as React.CSSProperties}>
                <Link href={`/soon/${o.slug}`} className="rows__a">
                  <span className="flex min-w-0 items-start gap-4">
                    <Icon name={o.icon} className="mt-0.5 h-5 w-5 shrink-0" />
                    <span className="min-w-0"><span className="t-title block">{o.title}</span><span className="mt-1 line-clamp-2 block max-w-[56ch] text-[14px] text-muted">{o.summary}</span></span>
                  </span>
                  <span className="pill pill--neutral shrink-0">Phase {o.phase}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </>
  );
}
