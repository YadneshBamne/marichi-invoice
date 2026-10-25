import { desc } from "drizzle-orm";
import { db } from "@/server/db/client";
import { reconciliationRuns } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { portfolioXirr, revenueReport, trialBalance } from "@/server/ledger/reports";
import { DataTable, KV, PageHead, Panel, StatusPill } from "@/components/ui/page";
import { Stat, StatGrid } from "@/components/ui/cards";
import { Downloads } from "@/components/ui/downloads";
import { formatCompactMoney, formatMoney } from "@/lib/money";
import { market } from "@/lib/countries";

export const metadata = { title: "Ledger" };

export default async function Ledger() {
  await requireUser(["ops", "admin"]);
  const now = new Date();
  const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10);
  const to = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
  const [tb, rev, y, runs] = await Promise.all([
    trialBalance(db),
    revenueReport(db, from, to), // ponytail: current month only; add a date picker when finance asks
    portfolioXirr(db),
    db.select().from(reconciliationRuns).orderBy(desc(reconciliationRuns.date)).limit(14),
  ]);
  // The total sits in the table as its last line, so it reads like the rest of the ledger.
  const lines: { code: string; debit: bigint; credit: bigint; total?: boolean }[] = tb.rows.length ? [...tb.rows, { code: "Total", debit: tb.totalDebit, credit: tb.totalCredit, total: true }] : [];

  return (
    <>
      <PageHead title="Ledger and reconciliation" sub="Every rupee is booked twice. The trial balance must balance, and the bank statement must tie out each day.">
        <Downloads href="/api/admin/ledger-export?type=trial-balance" label="Trial balance" />
        <Downloads href="/api/admin/ledger-export?type=general-ledger" label="General ledger" />
      </PageHead>

      <Panel title="This month" sub="Revenue and balance">
        <StatGrid>
          <Stat hero label="Net revenue this month" value={formatCompactMoney(rev.netRevenue)} note="fees + discount + penal, less losses" />
          <Stat label="Discount income" value={formatCompactMoney(rev.discountIncome)} note="this month" />
          <Stat label="Realised yield (XIRR)" value={y.xirr === null ? "n/a" : `${(y.xirr * 100).toFixed(2)}%`} note="on repaid invoices" />
          <Stat label="Trial balance" value={tb.balanced ? "Balanced" : "Out of balance"} tone={tb.balanced ? "good" : "bad"} note={`${formatMoney(tb.totalDebit)} each side`} />
        </StatGrid>
      </Panel>

      <Panel title="Trial balance" sub="All ledger accounts" flush>
        <DataTable rows={lines} rowKey={(r) => r.code} empty="No postings yet."
          cols={[
            { h: "Account", cell: (r) => r.total ? "Total" : <span className="font-mono text-[13px]">{r.code}</span> },
            { h: "Debit", align: "right", cell: (r) => <span className={r.total ? "font-semibold" : ""}>{formatMoney(r.debit)}</span> },
            { h: "Credit", align: "right", cell: (r) => <span className={r.total ? "font-semibold" : ""}>{formatMoney(r.credit)}</span> },
          ]} />
      </Panel>

      <Panel title="Revenue this month">
        <KV cols={2} rows={[
          [`Processing fees (ex-${market().tax.name})`, formatMoney(rev.feeIncome)], ["Discount income", formatMoney(rev.discountIncome)], ["Penal charges", formatMoney(rev.penalIncome)],
          ["Credit losses", `− ${formatMoney(rev.creditLoss)}`], ["Net revenue", <b key="n">{formatMoney(rev.netRevenue)}</b>], [`${market().tax.name} collected (payable)`, formatMoney(rev.gstCollected)],
        ]} />
      </Panel>

      <Panel title="Daily reconciliation" sub="Last 14 runs" flush>
        <DataTable rows={runs} rowKey={(r) => r.date} empty="No runs yet."
          cols={[
            { h: "Date", cell: (r) => r.date },
            { h: "Status", cell: (r) => <StatusPill status={r.status} /> },
            { h: "Variance", align: "right", cell: (r) => formatMoney(r.variance) },
            { h: "Exceptions", align: "right", cell: (r) => (r.exceptions as unknown[]).length },
          ]} />
      </Panel>
    </>
  );
}
