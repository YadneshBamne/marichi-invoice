import { requireUser } from "@/server/rbac";
import { can } from "@/server/permissions";
import { db } from "@/server/db/client";
import { listStatements } from "@/server/statements/service";
import { summaryFromJson, type Flag, type Summary } from "@/server/statements/analyse";
import { EmptyState, KV, Notice, PageHead, Panel, DataTable, Field, StatusDot, type Dot } from "@/components/ui/page";
import { formatMoney } from "@/lib/money";
import { upload } from "./actions";

export const metadata = { title: "Bank statements" };

const DOT: Record<Flag["severity"], Dot> = { high: "bad", medium: "wait", low: "none" };
const LABEL: Record<Flag["severity"], string> = { high: "Look closely", medium: "Check", low: "Note" };
const pct = (bps: number) => `${(bps / 100).toFixed(bps % 100 ? 1 : 0)}%`;
const month = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });

function Figures({ s }: { s: Summary }) {
  const rows: [string, string][] = [
    ["Period", `${s.periodFrom} to ${s.periodTo} (${s.months} month${s.months === 1 ? "" : "s"})`],
    ["Money in, average per month", formatMoney(s.avgMonthlyTurnover)],
    ["Money in / out, total", `${formatMoney(s.totalCredits)} / ${formatMoney(s.totalDebits)}`],
    ["Average balance", s.avgBalance === null ? "Not in the file" : formatMoney(s.avgBalance)],
    ["Lowest balance", s.minBalance === null ? "Not in the file" : formatMoney(s.minBalance)],
    ["Bounced payments", `${s.inwardReturns.count} from you, ${s.outwardReturns.count} to you`],
    ["Cash deposits", `${pct(s.cashShareBps)} of money in`],
    ["Biggest payer", s.topPayers.length ? `${pct(s.topPayerShareBps)} of money in` : "Not named in the file"],
  ];
  return <KV cols={2} rows={rows} />;
}

export default async function Statements({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const u = await requireUser(["seller"]);
  const q = await searchParams;
  const rows = await listStatements(db, u.businessId!);

  return (
    <>
      <PageHead title="Bank statements" sub="Upload the statement of the account your customers pay into. We read it and work out the figures a financier looks at: money in, balances, bounced payments and who pays you." />
      {q.ok && <div className="mb-6"><Notice tone="good">{q.ok}</Notice></div>}
      {q.error && <div className="mb-6"><Notice tone="bad">{q.error}</Notice></div>}

      {can(u, "invoice.upload") && (
        <Panel title="Upload a statement" sub="A CSV from net banking, or a PDF downloaded from net banking (not a scan or a photo). Up to 4 MB. Six months or more works best.">
          <form action={upload} className="grid max-w-2xl gap-6">
            <Field label="Statement file" hint="CSV or PDF">
              <input name="file" type="file" required accept=".csv,.pdf,text/csv,application/pdf" className="field font-normal" />
            </Field>
            <div><button className="btn btn-primary">Upload and read</button></div>
          </form>
          <p className="mt-8 max-w-[68ch] text-[14px] text-muted">
            What we check, and why: that the running balance adds up row by row, that dates run in order and no row is repeated, because a statement edited by hand rarely stays consistent.
            Then the figures: monthly money in and out, average and lowest balance, bounced cheques and auto-debits, the share of cash deposits, your biggest payers and payees, and any amount that came in and went straight out again.
            Nothing here approves or declines you. A person reads the figures with everything else.
          </p>
        </Panel>
      )}

      {rows.length === 0 ? (
        <EmptyState icon="file" title="No statement yet">Upload one above and the figures appear here.</EmptyState>
      ) : rows.map((r) => {
        const s = r.status === "parsed" && r.summary ? summaryFromJson(r.summary) : null;
        return (
          <Panel key={r.id}
            title={`${r.bankName ?? "Bank statement"}${r.accountLast4 ? ` ending ${r.accountLast4}` : ""}`}
            sub={`${r.fileName} · uploaded ${r.createdAt.toLocaleDateString("en-IN")}`}
            action={<StatusDot tone={s ? "done" : "bad"}>{s ? "Read" : "Could not read"}</StatusDot>}>
            {!s && <p className="font-medium text-r-600">{r.failure ?? "This file could not be read."}</p>}
            {s && (
              <div className="grid gap-9">
                {s.flags.length > 0 ? (
                  <ul className="rows">
                    {s.flags.map((f) => <li key={f.code} className="rows__a !justify-start !items-start"><span className="w-32 shrink-0"><StatusDot tone={DOT[f.severity]}>{LABEL[f.severity]}</StatusDot></span><span>{f.text}</span></li>)}
                  </ul>
                ) : <StatusDot tone="done">Nothing unusual found in this statement.</StatusDot>}
                <Figures s={s} />
                <DataTable rows={s.byMonth} rowKey={(m) => m.month}
                  cols={[
                    { h: "Month", cell: (m) => month(m.month) },
                    { h: "Money in", align: "right", cell: (m) => formatMoney(m.credits) },
                    { h: "Money out", align: "right", cell: (m) => formatMoney(m.debits) },
                    { h: "Average balance", align: "right", cell: (m) => (m.avgBalance === null ? "-" : formatMoney(m.avgBalance)) },
                    { h: "Lowest balance", align: "right", cell: (m) => (m.minBalance === null ? "-" : formatMoney(m.minBalance)) },
                  ]} />
                {(s.topPayers.length > 0 || s.topPayees.length > 0) && (
                  <div className="grid gap-x-12 gap-y-9 md:grid-cols-2">
                    {([["Who pays you most", s.topPayers], ["Who you pay most", s.topPayees]] as const).map(([title, list]) => (
                      <div key={title}>
                        <p className="t-label mb-3">{title}</p>
                        {list.length === 0 ? <p className="text-muted">Names could not be read from the narration.</p> : (
                          <ul className="rows">{list.map((p) => <li key={p.name} className="rows__a"><span className="min-w-0 truncate font-medium">{p.name}</span><span className="shrink-0 text-muted">{formatMoney(p.total)} · {p.count}×</span></li>)}</ul>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </Panel>
        );
      })}
    </>
  );
}
