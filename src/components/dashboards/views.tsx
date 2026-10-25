import Link from "next/link";
import type { buyerDashboard, opsDashboard, sellerDashboard } from "@/server/reports/dashboards";
import { Empty, Pill, Stat, StatGrid, toneDot, type Tone } from "@/components/ui/cards";
import { Bars, Donut, HBars, Ring } from "@/components/ui/charts";
import { DataTable, KV, PageHead, Panel, StatusDot } from "@/components/ui/page";
import { formatCompactMoney, formatMoney } from "@/lib/money";
import { buyerSteps, sellerSteps } from "@/lib/next-steps";
import { NextSteps } from "./next-steps";
import { Downloads } from "@/components/ui/downloads";

// Pure presentation: data in, JSX out. Pages fetch; /design/dashboards renders the same views with sample data.
export type SellerData = Awaited<ReturnType<typeof sellerDashboard>>;
export type BuyerData = Awaited<ReturnType<typeof buyerDashboard>>;
export type OpsData = Awaited<ReturnType<typeof opsDashboard>>;

const STAGE: Record<string, string> = {
  uploaded: "Uploaded", validated: "Validated", sent_for_confirmation: "Awaiting buyer", confirmed: "Confirmed", eligible: "Ready for offer",
  disputed: "Disputed", financed: "Financed", due: "Due", overdue: "Overdue", paid: "Paid", rejected: "Rejected", written_off: "Written off",
};
const ORDER = Object.keys(STAGE);
const dueTone = (dpd: number): Tone => (dpd > 5 ? "bad" : dpd > 0 ? "warn" : "good");
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const RED = "var(--color-p-600)";

/** A list of links on hairline rows: what needs you, the work queues. `mark` is the dot's tone, `end` what sits on the right. */
function LinkRows({ rows }: { rows: { key: string; href: string; text: string; tone: Tone; end: React.ReactNode }[] }) {
  return (
    <ul className="rows">
      {rows.map((r, i) => (
        <li key={r.key} data-reveal="row" style={{ "--i": i } as React.CSSProperties}>
          <Link href={r.href} className="rows__a"><StatusDot tone={toneDot(r.tone)}>{r.text}</StatusDot><span className="shrink-0">{r.end}</span></Link>
        </li>
      ))}
    </ul>
  );
}
const Open = () => <span className="m-link text-[14px]">Open</span>;

export function SellerDashboardView({ d, first, exports = true, company }: { d: SellerData; first: string; exports?: boolean; company?: string }) {
  const todo = [
    d.attention.offers && { key: "offers", href: "/seller/invoices", text: `${plural(d.attention.offers, "offer")} waiting for your answer`, tone: "warn" as Tone },
    d.attention.toSign && { key: "sign", href: "/seller/agreements", text: `${plural(d.attention.toSign, "document")} to sign`, tone: "warn" as Tone },
    d.overdue && { key: "overdue", href: "/seller/invoices", text: `${plural(d.overdue, "invoice")} past due`, tone: "bad" as Tone },
    d.attention.disputes && { key: "disputes", href: "/support", text: `${plural(d.attention.disputes, "open dispute")}`, tone: "bad" as Tone },
    d.attention.tickets && { key: "tickets", href: "/support", text: `${plural(d.attention.tickets, "open support request")}`, tone: "neutral" as Tone },
  ].filter(Boolean) as { key: string; href: string; text: string; tone: Tone }[];
  const stages = ORDER.filter((s) => d.pipeline[s]).map((s) => ({ label: STAGE[s], value: d.pipeline[s], tone: s === "overdue" || s === "disputed" ? RED : undefined }));
  const used = d.limit > 0n ? Number((d.outstanding * 1000n) / d.limit) / 1000 : 0;

  return (
    <>
      <PageHead title={`Hello, ${first}`} sub={`${company ? company + " · " : ""}Your financing at a glance.`}>
        <Link className="btn btn-primary" href="/seller/invoices">Upload invoice</Link>
        {exports && <Downloads href="/api/export/invoices" label="Invoices" small={false} />}
      </PageHead>
      <NextSteps steps={sellerSteps({ kyb: d.kyb, ...d.setup })} />
      {d.kyb !== "approved" ? <Panel title="Your numbers"><Empty>Your limit, balances and invoices appear here once your business is verified.</Empty></Panel> : <>
        <Panel title="At a glance" sub="Today">
          <StatGrid tour="kpis">
            <Stat hero label="Available credit" value={formatCompactMoney(d.available)} note={`of ${formatCompactMoney(d.limit)} limit`} href="/seller/invoices" />
            <Stat label="Outstanding" value={formatCompactMoney(d.outstanding)} note={plural(d.upcoming.length, "open invoice")} href="/seller/invoices" />
            <Stat label="Financed to date" value={formatCompactMoney(d.financedToDate)} note="gross advances" />
            <Stat label="Fees & discount paid" value={formatCompactMoney(d.feesPaid)} note="processing + discount" />
          </StatGrid>
        </Panel>
        <Panel title="Needs your attention" tour="todo">
          {todo.length ? <LinkRows rows={todo.map((t) => ({ ...t, end: <Open /> }))} /> : <Empty>You&apos;re all caught up.</Empty>}
        </Panel>
        <Panel title="Paid out" sub="Last 7 days">
          <Bars
            data={d.funding7d.map((x) => ({ label: new Date(x.date).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }), value: Number(x.amount / 100n) }))}
            format={(n) => formatCompactMoney(BigInt(n) * 100n)}
          />
        </Panel>
        <Panel title="Credit limit" sub="Used and free">
          <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
            <Ring value={used} size={120} label={`${Math.round(used * 100)}%`} />
            <KV rows={[["Limit", formatMoney(d.limit)], ["Outstanding", formatMoney(d.outstanding)], ["Available", formatMoney(d.available)]]} />
          </div>
        </Panel>
        <Panel title="Invoice pipeline">{stages.length ? <HBars rows={stages} /> : <Empty>No invoices yet. Upload your first one to get an offer in minutes.</Empty>}</Panel>
        <Panel title="Repayment schedule" sub="What you will owe, by due date" flush>
          <DataTable
            rows={d.upcoming} rowKey={(r) => r.invoiceId}
            empty="Nothing due. Financed invoices appear here with their due dates."
            cols={[
              { h: "Invoice", cell: (r) => r.number },
              { h: "Buyer", cell: (r) => r.buyer },
              { h: "Due", cell: (r) => r.due },
              { h: "Amount", align: "right", cell: (r) => formatMoney(r.amount) },
              { h: "Status", align: "right", cell: (r) => <StatusDot tone={toneDot(dueTone(r.dpd))}>{r.dpd > 0 ? `${r.dpd}d late` : "On track"}</StatusDot> },
            ]}
          />
        </Panel>
        <Panel title="Recent payouts">
          {d.recent.length ? (
            <ul className="rows">
              {d.recent.map((r, i) => (
                <li key={r.number} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="rows__a">
                  <span><span className="font-semibold">{r.number}</span><span className="t-label ml-3 font-normal text-faint">{r.at?.toLocaleDateString("en-IN")}</span></span>
                  <span className="t-title">{formatCompactMoney(r.amount)}</span>
                </li>
              ))}
            </ul>
          ) : <Empty>No payouts yet.</Empty>}
        </Panel>
      </>}
    </>
  );
}


export function BuyerDashboardView({ d, first, exports = true, company }: { d: BuyerData; first: string; exports?: boolean; company?: string }) {
  return (
    <>
      <PageHead title={`Hello, ${first}`} sub={`${company ? company + " · " : ""}Invoices to confirm and payments coming due.`}>
        <Link className="btn btn-primary" href="/buyer/invoices">Review invoices</Link>
        {exports && <Downloads href="/api/export/invoices" label="Invoices" small={false} />}
      </PageHead>
      <NextSteps steps={buyerSteps({ kyb: d.kyb, confirmed: d.confirmed, autopay: d.autopay })} />
      <Panel title="At a glance" sub="Today">
        <StatGrid tour="kpis">
          <Stat hero label="Awaiting your confirmation" value={String(d.pendingCount)} note={`${formatCompactMoney(d.pendingValue)} in total`} href="/buyer/invoices" />
          <Stat label="Due in 30 days" value={formatCompactMoney(d.due30Value)} note={plural(d.due30Count, "invoice")} href="/buyer/invoices" />
          <Stat label="Overdue" value={formatCompactMoney(d.overdueValue)} note={d.overdueCount ? plural(d.overdueCount, "invoice") : "None"} tone={d.overdueCount ? "bad" : "good"} />
          <Stat label="Suppliers" value={String(d.suppliers.length)} note="linked to you" />
        </StatGrid>
      </Panel>
      <Panel title="To confirm" flush action={<Link className="m-link text-[14px]" href="/buyer/invoices">See all</Link>}>
        <DataTable
          rows={d.awaiting} rowKey={(r) => r.id} empty="Nothing waiting for you."
          cols={[
            { h: "Invoice", cell: (r) => r.number },
            { h: "Supplier", cell: (r) => r.seller },
            { h: "Due", cell: (r) => r.due },
            { h: "Amount", align: "right", cell: (r) => formatMoney(r.amount) },
          ]}
        />
      </Panel>
      <Panel title="Upcoming payments" flush>
        <DataTable
          rows={d.upcoming} rowKey={(r) => r.id} empty="No payments due."
          cols={[
            { h: "Invoice", cell: (r) => r.number },
            { h: "Supplier", cell: (r) => r.seller },
            { h: "Due", cell: (r) => r.due },
            { h: "Amount", align: "right", cell: (r) => formatMoney(r.amount) },
            { h: "Status", align: "right", cell: (r) => <StatusDot tone={toneDot(dueTone(r.dpd))}>{r.dpd > 0 ? `${r.dpd}d late` : "Upcoming"}</StatusDot> },
          ]}
        />
      </Panel>
      <Panel title="Supplier participation" sub="By value financed">
        {d.suppliers.length ? (
          <HBars
            rows={d.suppliers.map((s) => ({ label: s.seller, value: Number(s.volume / 100n), note: `${s.invoices} invoices · ${s.terms}-day terms` }))}
            format={(n) => formatCompactMoney(BigInt(n) * 100n)}
          />
        ) : <Empty>No suppliers have linked to you yet.</Empty>}
      </Panel>
    </>
  );
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "");
const hours = (h: number | null) => (h === null ? "n/a" : h < 1 ? `${Math.round(h * 60)} min` : h < 48 ? `${h.toFixed(1)} h` : `${(h / 24).toFixed(1)} d`);


export function OpsDashboardView({ d }: { d: OpsData }) {
  const q = d.queues;
  const queues: { label: string; n: number; href: string; bad?: boolean }[] = [
    { label: "KYB reviews", n: q.kyb, href: "/admin/kyb" },
    { label: "Underwriting referrals", n: q.underwriting, href: "/admin/underwriting" },
    { label: "Payouts awaiting approval", n: q.approvals, href: "/admin/disbursements" },
    { label: "Failed payouts", n: q.failedPayouts, href: "/admin/disbursements", bad: true },
    { label: "Unmatched bank credits", n: q.unmatched, href: "/admin/collections", bad: true },
    { label: "Open fraud cases", n: d.fraud.open, href: "/admin/fraud", bad: d.fraud.high > 0 },
    { label: "Support tickets (SLA missed)", n: q.ticketsBreached, href: "/admin/support?view=breached", bad: true },
    { label: "Support tickets (open)", n: q.ticketsOpen, href: "/admin/support" },
  ];
  const f = d.funnel;
  const b = d.buckets;
  const cents = (p: bigint) => Number(p / 100n);

  return (
    <>
      <PageHead title="Operations overview" sub="Volume, book health and the work waiting for your team.">
        <Downloads href="/api/export/invoices" label="Invoices" small={false} />
        <Link className="btn btn-ghost" href="/admin/ledger">Ledger & revenue</Link>
      </PageHead>

      <Panel title="At a glance" sub="This month">
        <StatGrid tour="kpis">
          <Stat hero label="Funded this month" value={formatCompactMoney(d.gtvMonth)} note={d.gtvChangePct === null ? "No prior month yet" : `${d.gtvChangePct >= 0 ? "+" : ""}${d.gtvChangePct}% vs last month`} />
          <Stat label="Active book" value={formatCompactMoney(d.book)} note={`${d.openInvoices} open invoices`} />
          <Stat label="30+ days past due" value={`${d.npaPct}%`} note="of book by value" tone={d.npaPct > 3 ? "bad" : "good"} />
          <Stat label="Capital deployed" value={`${d.utilizationPct}%`} note={`${formatCompactMoney(d.deployed)} of ${formatCompactMoney(d.capital)}`} />
        </StatGrid>
      </Panel>

      <Panel title="Work queues" sub="Waiting for your team" tour="queues">
        <LinkRows rows={queues.map((x) => ({
          key: x.label, href: x.href, text: x.label, tone: (x.n === 0 ? "good" : x.bad ? "bad" : "warn") as Tone,
          end: <span className={`t-title ${x.bad && x.n > 0 ? "text-[var(--red-text)]" : ""}`}>{x.n}</span>,
        }))} />
      </Panel>

      <Panel title="Funded per month" sub="Last six months">
        <Bars data={d.months.map((m) => ({ label: m.label, value: cents(m.amount) }))} format={(n) => formatCompactMoney(BigInt(n) * 100n)} highlight={5} />
      </Panel>

      <Panel title="Invoice funnel" sub="Last 30 days">
        <HBars rows={[
          { label: "Uploaded", value: f.uploaded },
          { label: "Confirmed by buyer", value: f.confirmed, note: pct(f.confirmed, f.uploaded) },
          { label: "Offer made", value: f.offered, note: pct(f.offered, f.confirmed) },
          { label: "Offer accepted", value: f.accepted, note: pct(f.accepted, f.offered) },
          { label: "Funded", value: f.funded, note: pct(f.funded, f.accepted) },
        ]} />
      </Panel>

      <Panel title="Book by days past due">
        <Donut
          slices={[
            { label: "Current", value: cents(b["0"]) }, { label: "1–30 days", value: cents(b["1-30"]) }, { label: "31–60", value: cents(b["31-60"]) },
            { label: "61–90", value: cents(b["61-90"]) }, { label: "90+ (NPA)", value: cents(b["90+"]), color: "var(--c5)" },
          ]}
          center={formatCompactMoney(d.book)} sub="outstanding" format={(n) => formatCompactMoney(BigInt(n) * 100n)}
        />
      </Panel>

      <Panel title="Capital" sub="Deployed and free">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-5">
          <Ring value={d.utilizationPct} max={100} size={120} label={`${d.utilizationPct}%`} />
          <KV rows={[["Capital", formatCompactMoney(d.capital)], ["Deployed", formatCompactMoney(d.deployed)], ["Escrow balance", formatCompactMoney(d.escrow)]]} />
        </div>
      </Panel>

      <Panel title="Turnaround" sub="Median">
        <KV rows={[["Upload → buyer confirmation", hours(d.tatConfirmHours)], ["Confirmation → money out", hours(d.tatPayoutHours)]]} />
        <p className="t-label mt-3 font-normal text-faint">Targets: decision under 4 h, disbursement under 24 h.</p>
      </Panel>

      <Panel title="Reconciliation">
        <KV rows={[
          ["Escrow balance", formatCompactMoney(d.escrow)],
          ["Last reconciliation", d.recon ? <StatusDot tone={d.recon.status === "tied" ? "done" : "bad"}>{d.recon.date} · {d.recon.status}</StatusDot> : <Pill>not run yet</Pill>],
        ]} />
      </Panel>

      <Panel title="Risk">
        <KV rows={[["Open fraud cases", String(d.fraud.open)], ["High severity", String(d.fraud.high)], ["Book 30+ DPD", `${d.npaPct}%`]]} />
      </Panel>
    </>
  );
}
