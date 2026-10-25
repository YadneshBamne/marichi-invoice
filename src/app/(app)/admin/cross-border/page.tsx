import { z } from "zod";
import { db } from "@/server/db/client";
import { requireUser } from "@/server/rbac";
import { CROSS, exposure, foreignBuyers, recordForeignPayment } from "@/server/crossborder/service";
import { gateway } from "@/server/integrations/gateway";
import { DataTable, Field, Notice, PageHead, Panel, StatusPill } from "@/components/ui/page";
import { Stat, StatGrid } from "@/components/ui/cards";
import { formatCompactMoney, formatMoney, formatMinor, rupeesToPaise } from "@/lib/money";
import { attempt } from "../../financier/attempt";

export const metadata = { title: "Cross-border" };
const PATH = "/admin/cross-border";
const input = "field font-normal";

async function receive(fd: FormData) {
  "use server";
  await requireUser(["ops", "admin"]);
  await attempt(PATH, async () => {
    const f = z.object({ accountNumber: z.string().min(6), currency: z.string().length(3), amount: z.string(), utr: z.string().min(4) }).parse(Object.fromEntries(fd));
    const r = await recordForeignPayment(db, { accountNumber: f.accountNumber.trim(), currency: f.currency, foreignAmount: rupeesToPaise(f.amount), utr: f.utr.trim(), receivedAt: new Date() });
    return r.status === "replayed" ? "That payment was already recorded." : `Converted to ${formatMoney(r.inr)} at ₹${(Number(r.rateMicro) / 1_000_000).toFixed(4)} and applied to the invoice.`;
  });
}

export default async function CrossBorder({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  await requireUser(["ops", "admin"]);
  const q = await searchParams;
  const [exp, buyers] = await Promise.all([exposure(db), foreignBuyers(db)]);
  const total = exp.reduce((a, e) => a + e.principal, 0n);
  return (
    <>
      <PageHead title="Cross-border" sub="Overseas buyers, open exposure by currency and country, and foreign-currency receipts." />
      {q.ok && <div className="mb-6"><Notice tone="good">{q.ok}</Notice></div>}
      {q.error && <div className="mb-6"><Notice tone="bad">{q.error}</Notice></div>}
      <Panel title="Open exposure" sub="Advanced against export invoices">
        <StatGrid>
          <Stat hero label="Advanced" value={formatCompactMoney(total)} note={formatMoney(total)} />
          <Stat label="Currencies" value={String(new Set(exp.map((e) => e.currency)).size)} note="in open exposure" />
          <Stat label="Buyer countries" value={String(new Set(exp.map((e) => e.country)).size)} note="in open exposure" />
        </StatGrid>
      </Panel>
      <Panel title="By currency" sub="And buyer country" flush>
        <DataTable rows={exp} rowKey={(e) => `${e.currency}${e.country}`} empty="No export invoices outstanding."
          cols={[
            { h: "Currency", cell: (e) => e.currency },
            { h: "Buyer country", cell: (e) => e.country },
            { h: "Invoices", align: "right", cell: (e) => e.invoices },
            { h: "Invoiced", align: "right", cell: (e) => formatMinor(e.foreign, e.currency) },
            { h: "Advanced (₹)", align: "right", cell: (e) => formatMoney(e.principal) },
            { h: "Share", align: "right", cell: (e) => `${total > 0n ? Number((e.principal * 100n) / total) : 0}%` },
          ]} />
      </Panel>
      <Panel title="Record a foreign-currency credit" sub="From the bank's credit advice for the invoice's collection account.">
        <form action={receive} className="grid max-w-3xl gap-x-8 gap-y-6 sm:grid-cols-2">
          <Field label="Collection account number" className="sm:col-span-2"><input name="accountNumber" required className={input} /></Field>
          <Field label="Currency"><select name="currency" className={input}>{CROSS.currencies.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Amount received"><input name="amount" inputMode="decimal" required className={input} /></Field>
          <Field label="Bank reference" className="sm:col-span-2"><input name="utr" required className={input} /></Field>
          <div className="grid gap-4 sm:col-span-2">
            <button className="btn btn-primary justify-self-start">Convert and apply</button>
            <p className="max-w-[62ch] text-[13px] text-muted">Converted at the day&apos;s rate less {CROSS.settleSpreadBps / 100}% for the bank&apos;s spread. A shortfall stays with the seller; a surplus is paid back to them.</p>
          </div>
        </form>
      </Panel>
      <Panel title="Overseas buyers" flush>
        <DataTable rows={buyers} rowKey={(b) => b.id} empty="No overseas buyers yet."
          cols={[
            { h: "Company", cell: (b) => b.name },
            { h: "Country", cell: (b) => b.country },
            { h: "Registration", cell: (b) => <span className="font-mono text-[13px] font-normal text-muted">{b.taxId}</span> },
            { h: "Verification", cell: (b) => <StatusPill status={b.status} /> },
          ]} />
      </Panel>
    </>
  );
}
