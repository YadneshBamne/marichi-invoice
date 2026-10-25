import { revalidatePath } from "next/cache";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { businesses, limitReviews, underwritingDecisions } from "@/server/db/schema";
import { generateOffer } from "@/server/offers/service";
import { requireUser } from "@/server/rbac";
import { pendingReviews, reviewUnderwriting } from "@/server/underwriting/service";
import { DataTable, EmptyState, Field, KV, PageHead, Panel, ReviewCard } from "@/components/ui/page";
import { Pill } from "@/components/ui/cards";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Underwriting" };

const Form = z.object({ decisionId: z.uuid(), outcome: z.enum(["approve", "decline"]), note: z.string().min(1) });

async function decide(fd: FormData) {
  "use server";
  const u = await requireUser(["ops", "admin"]);
  const f = Form.parse(Object.fromEntries(fd));
  await reviewUnderwriting(db, { ...f, reviewerId: u.id, reviewerRole: u.role });
  if (f.outcome === "approve") { // best effort; the worker also generates offers for approved invoices
    const [d] = await db.select({ invoiceId: underwritingDecisions.invoiceId }).from(underwritingDecisions).where(eq(underwritingDecisions.id, f.decisionId));
    await generateOffer(db, d.invoiceId).catch((e) => console.error("[offer]", e.message));
  }
  revalidatePath("/admin/underwriting");
}

export default async function UnderwritingQueue() {
  await requireUser(["ops", "admin"]);
  const [rows, reviews] = await Promise.all([
    pendingReviews(db),
    db.select({ r: limitReviews, name: businesses.legalName }).from(limitReviews).innerJoin(businesses, eq(businesses.id, limitReviews.businessId)).orderBy(desc(limitReviews.createdAt)).limit(15),
  ]);
  return (
    <>
      <PageHead title="Underwriting" sub="Invoices the policy could not decide on its own. Approve to release an offer, or decline with a reason." />
      <Panel title="Referred invoices" sub={`${rows.length} waiting`}>
        {rows.length === 0 ? <EmptyState title="Nothing waiting">Referred invoices will appear here.</EmptyState> : (
          <div className="grid gap-5">
            {rows.map(({ d, inv }) => (
              <ReviewCard key={d.id} title={`Invoice ${inv.invoiceNumber}`}
                meta={<><Pill tone={d.riskGrade === "D" || d.riskGrade === "E" ? "bad" : "neutral"}>Grade {d.riskGrade}</Pill><span>PD {(Number(d.pd) * 100).toFixed(1)}%</span></>}
                aside={<p className="t-title">{formatMoney(inv.amount)}</p>}
                actions={
                  <form action={decide} className="flex flex-wrap items-end gap-x-5 gap-y-3 py-1">
                    <input type="hidden" name="decisionId" value={d.id} />
                    <Field label="Review note" className="min-w-52 flex-1"><input name="note" required className="field" /></Field>
                    <button name="outcome" value="approve" className="btn btn-primary btn-sm">Approve</button>
                    <button name="outcome" value="decline" className="btn btn-danger btn-sm">Decline</button>
                  </form>
                }>
                <KV rows={[["Proposed advance", `${d.advanceRateBps / 100}%`], ["Proposed discount", `${d.discountRateBps / 100}% p.a.`]]} />
                <p className="t-label mt-5 text-faint">Why it was referred</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">{(d.reasons as { code: string; text: string }[]).map((r) => <li key={r.code}>{r.text}</li>)}</ul>
              </ReviewCard>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Credit limit reviews" sub="Recent, every seller" flush>
        <p className="lr__lede lr__lede--flush">Every seller&apos;s limit is reviewed regularly: lowered after late payment, raised after a clean record. Unchanged reviews are listed too.</p>
        <DataTable rows={reviews} rowKey={(x) => x.r.id} empty="No reviews yet. A seller is first reviewed after a full review period."
          cols={[
            { h: "Seller", cell: (x) => x.name },
            { h: "Before", align: "right", cell: (x) => formatMoney(x.r.before) },
            { h: "After", align: "right", cell: (x) => formatMoney(x.r.after) },
            { h: "Why", cell: (x) => <span className="font-normal text-muted">{x.r.reason}</span> },
            { h: "When", cell: (x) => <span className="font-normal text-muted">{x.r.createdAt.toISOString().slice(0, 10)}</span> },
          ]} />
      </Panel>
    </>
  );
}
