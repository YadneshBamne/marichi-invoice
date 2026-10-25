import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { businesses, invoiceConfirmations, invoices, virtualAccounts } from "@/server/db/schema";
import { after } from "next/server";
import { requireUser } from "@/server/rbac";
import { assertCan, can } from "@/server/permissions";
import { DataTable, Notice, PageHead, Panel, ReviewCard, StatusPill, Pop, PopField } from "@/components/ui/page";
import { respondToInvoice } from "@/server/confirmations/service";
import { underwriteInvoice } from "@/server/underwriting/service";
import { generateOffer } from "@/server/offers/service";
import { redirect } from "next/navigation";
import { raiseDispute } from "@/server/support/disputes";
import { formatMoney, rupeesToPaise } from "@/lib/money";
import { myMandate } from "@/server/collections/nach";
import { maskTail } from "@/server/crypto";
import { Autopay } from "./autopay";
import { razorpayConfigFromEnv, registrationLink } from "@/server/integrations/razorpay-mandates";
import { acceptanceText } from "@/server/confirmations/wording";
import { market } from "@/lib/countries";

const Form = z.object({
  invoiceId: z.uuid(),
  decision: z.enum(["confirm", "dispute", "clarify"]),
  note: z.string().optional(),
});

async function respond(fd: FormData) {
  "use server";
  const u = await requireUser(["buyer"]);
  assertCan(u, "invoice.confirm");
  const h = await headers();
  const { status } = await respondToInvoice(db, {
    ...Form.parse(Object.fromEntries(fd)),
    actor: {
      id: u.id, email: u.email, role: u.role, businessId: u.businessId,
      ip: h.get("x-forwarded-for")?.split(",")[0].trim(), userAgent: h.get("user-agent") ?? undefined,
    },
  });
  const { invoiceId } = Form.parse(Object.fromEntries(fd));
  // Best effort so the seller sees a decision fast; the worker retries if e.g. the bureau is down.
  if (status === "eligible") {
    // The bureau pull and offer take several seconds: run them after the response so the buyer is not kept waiting.
    after(async () => {
      try {
        const d = await underwriteInvoice(db, invoiceId);
        if (d.decision === "approved") await generateOffer(db, invoiceId);
      } catch (e) {
        console.error("[underwrite]", (e as Error).message);
      }
    });
  }
  revalidatePath("/buyer/invoices");
}

async function dispute(fd: FormData) {
  "use server";
  const u = await requireUser(["buyer"]);
  assertCan(u, "invoice.confirm");
  const amount = String(fd.get("amount") ?? "").trim();
  const t = await raiseDispute(db, {
    invoiceId: z.uuid().parse(fd.get("invoiceId")), actor: u, reason: String(fd.get("reason") ?? ""), disputedAmount: amount ? rupeesToPaise(amount) : undefined,
  });
  redirect(`/support/${t.id}`);
}

export default async function BuyerInvoices() {
  const u = await requireUser(["buyer"]);
  const [mandateRow, rows, payables] = await Promise.all([
    myMandate(db, u.businessId!),
    db.select({ i: invoices, seller: businesses.legalName, c: invoiceConfirmations }).from(invoices)
      .innerJoin(businesses, eq(businesses.id, invoices.sellerId)).leftJoin(invoiceConfirmations, eq(invoiceConfirmations.invoiceId, invoices.id))
      .where(eq(invoices.buyerId, u.businessId!)).orderBy(desc(invoices.createdAt)),
    db.select({ i: invoices, seller: businesses.legalName, va: virtualAccounts }).from(invoices)
      .innerJoin(businesses, eq(businesses.id, invoices.sellerId)).innerJoin(virtualAccounts, eq(virtualAccounts.invoiceId, invoices.id))
      .where(and(eq(invoices.buyerId, u.businessId!), inArray(invoices.status, ["financed", "due", "overdue"]))).orderBy(asc(invoices.dueDate)),
  ]);
  const pending = rows.filter((r) => r.i.status === "sent_for_confirmation");
  const done = rows.filter((r) => r.i.status !== "sent_for_confirmation" && r.c);
  const lead = can(u, "invoice.confirm");
  // With Razorpay the buyer authorises at a page Razorpay hosts; a failed lookup just means no link is shown yet.
  const rzp = razorpayConfigFromEnv();
  const authUrl = mandateRow?.status === "pending" && mandateRow.providerRef && rzp ? await registrationLink(rzp, mandateRow.providerRef).catch(() => null) : null;
  const mandate = mandateRow && { id: mandateRow.id, status: mandateRow.status, maskedAccount: maskTail(mandateRow.accountNumber), ifsc: mandateRow.ifsc, maxLabel: formatMoney(mandateRow.maxAmount), authUrl };

  return (
    <>
      <PageHead title="Invoices" sub="Confirm invoices from your suppliers, and pay the ones already financed to the account shown." />
      <Panel title={`To confirm (${pending.length})`} sub="Waiting for your confirmation">
        {pending.length === 0 ? <p className="max-w-[52ch] text-muted"><span className="t-title block text-ink">Nothing pending</span><span className="mt-2 block">Invoices from your suppliers will appear here to confirm.</span></p> : (
          <div className="grid gap-5 2xl:grid-cols-2">
            {pending.map(({ i, seller, c }) => (
              <ReviewCard key={i.id} title={`${seller}  ${i.invoiceNumber}`}
                meta={<><span>Dated {i.invoiceDate}</span><span>due {i.dueDate}</span>{i.poReference && <span>PO {i.poReference}</span>}</>}
                aside={<p className="t-title">{formatMoney(i.amount)}</p>}
                actions={!lead ? <p className="t-label text-faint">Only an approver or the owner can confirm an invoice. Ask one of them.</p> : (
                  <form action={respond} className="flex flex-wrap items-center gap-x-3 gap-y-3">
                    <input type="hidden" name="invoiceId" value={i.id} />
                    <input name="note" aria-label="Note" placeholder="Note (required to dispute or ask)" className="field-inline min-w-48 flex-1 font-normal" />
                    <button name="decision" value="confirm" className="btn btn-primary btn-sm">Confirm</button>
                    <button name="decision" value="clarify" className="btn btn-ghost btn-sm">Ask a question</button>
                    <button name="decision" value="dispute" className="btn btn-danger btn-sm">Dispute</button>
                  </form>
                )}>
                {c?.status === "clarification" && <div className="mb-3"><Notice tone="info">You asked: {c.note}</Notice></div>}
                <details className="text-muted">
                  <summary className="cursor-pointer"><span className="m-link">What you agree to by confirming</span></summary>
                  <ol className="mt-3 list-decimal space-y-1.5 pl-5">{acceptanceText({ buyer: u.biz?.displayName ?? u.biz?.legalName ?? "your company", seller, invoiceNumber: i.invoiceNumber, amount: formatMoney(i.amount), dueDate: i.dueDate }).map((t, k) => <li key={k}>{t}</li>)}</ol>
                </details>
              </ReviewCard>
            ))}
          </div>
        )}
      </Panel>

      <Autopay mandate={mandate} canManage={lead} mock={(process.env.INTEGRATIONS_MODE ?? "mock") === "mock"} />

      {payables.length > 0 && (
        <Panel title="Payments due" sub="These invoices were assigned to Marichi Labs. Pay only to the account shown." flush>
          <DataTable rows={payables} rowKey={({ i }) => i.id}
            cols={[
              { h: "Invoice", cell: ({ i, seller }) => <>{i.invoiceNumber}<span className="block text-[13px] font-normal text-muted">{seller}</span></> },
              { h: "Amount", align: "right", cell: ({ i }) => formatMoney(i.amount) },
              { h: "Due", cell: ({ i }) => <span className="flex items-center gap-3">{i.dueDate}{i.status === "overdue" && <StatusPill status="overdue" />}</span> },
              { h: "Pay to", cell: ({ va }) => <span className="font-mono text-[13px] font-normal">{va.accountNumber}<span className="block text-[13px] text-muted">{market().ids.bankCode.label} {va.ifsc}</span></span> },
              { h: "Reference", cell: ({ i }) => <span className="font-mono text-[13px] font-normal">{i.invoiceNumber}</span> },
              { h: "", align: "right", cell: ({ i }) => lead && (
                <Pop id={`dp-${i.id}`} label="Dispute" cls="btn btn-ghost btn-sm">
                  <form action={dispute} className="grid gap-4">
                    <input type="hidden" name="invoiceId" value={i.id} />
                    <PopField label="What is wrong?"><input name="reason" required className="field font-normal" /></PopField>
                    <PopField label="Disputed amount (leave blank for all)"><input name="amount" inputMode="decimal" className="field font-normal" /></PopField>
                    <button className="btn btn-danger btn-sm w-full">Raise dispute</button>
                  </form>
                </Pop>
              ) },
            ]} />
        </Panel>
      )}

      {done.length > 0 && (
        <Panel title="Already responded" flush>
          <DataTable rows={done} rowKey={({ i }) => i.id}
            cols={[
              { h: "Invoice", cell: ({ i, seller }) => <>{i.invoiceNumber}<span className="block text-[13px] font-normal text-muted">{seller}</span></> },
              { h: "Amount", align: "right", cell: ({ i }) => formatMoney(i.amount) },
              { h: "Your response", cell: ({ c }) => <span className="flex items-center gap-3"><StatusPill status={c!.status} />{c!.method === "deemed" && <span className="t-label font-normal text-faint">deemed</span>}</span> },
            ]} />
        </Panel>
      )}
    </>
  );
}
