import { notFound } from "next/navigation";
import { AppShell } from "@/components/shell/app-shell";
import { NextSteps } from "@/components/dashboards/next-steps";
import { Empty, Pill, Stat, StatGrid } from "@/components/ui/cards";
import { Bars, Donut, HBars, LineChart, Ring, Sparkline } from "@/components/ui/charts";
import { Downloads } from "@/components/ui/downloads";
import { Icon } from "@/components/ui/icons";
import { LedgerRow } from "@/components/ui/ledger";
import { LineReveal, Reveal, Rule } from "@/components/ui/motion";
import { DataTable, EmptyState, Field, KV, Notice, PageHead, Panel, Pop, PopField, ReviewCard, StatusDot, StatusPill, Tabs } from "@/components/ui/page";
import { Thread } from "@/components/ui/thread";
import { sellerSteps } from "@/lib/next-steps";
import { DialogDemo, FormDemo } from "./demos";

// The reference for building pages: every kit component and variant, with sample data. No database, no auth, dev only.
// ?menu=1 opens the full-screen menu. Copy a pattern from here rather than inventing one.
export const metadata = { title: "Design kit" };

const STATUSES = ["paid", "approved", "pending", "under_review", "financed", "open", "overdue", "rejected", "disputed", "draft"];
const rows = [
  { id: "1", no: "INV-2041", buyer: "Big Corp Ltd", due: "12 Nov 2026", amount: "₹6,00,000", status: "overdue" },
  { id: "2", no: "INV-2044", buyer: "Orbit Retail", due: "28 Nov 2026", amount: "₹4,50,000", status: "financed" },
  { id: "3", no: "INV-2049", buyer: "Big Corp Ltd", due: "13 Dec 2026", amount: "₹7,10,000", status: "pending" },
  { id: "4", no: "INV-2036", buyer: "Delta Packaging", due: "30 Oct 2026", amount: "₹12,00,000", status: "paid" },
];
const trend = Array.from({ length: 30 }, (_, i) => 6 + Math.sin(i / 3) * 2 + i / 12);
const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label, i) => ({ label, value: [0, 38, 52, 71, 0, 24, 0][i] }));
const thread = [
  { id: "a", authorRole: "seller", body: "The buyer disputes the quantity on line 3. Can you check?", createdAt: new Date(Date.now() - 86_400_000) },
  { id: "b", authorRole: "ops", body: "Checked with the buyer. We will pause funding until they confirm the corrected invoice.", createdAt: new Date(Date.now() - 3_600_000) },
  { id: "c", authorRole: "ops", body: "Internal: second dispute from this buyer this quarter.", createdAt: new Date(Date.now() - 1_800_000), internal: true },
  { id: "d", authorRole: "system", body: "Funding paused for INV-2049.", createdAt: new Date() },
];

const Spec = ({ name, children }: { name: string; children: React.ReactNode }) => (
  <div className="border-t border-hair py-5 first:border-t-0 first:pt-0"><p className="t-label mb-3 text-faint">{name}</p>{children}</div>
);

export default async function Kit({ searchParams }: { searchParams: Promise<{ menu?: string }> }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { menu } = await searchParams;
  return (
    <AppShell user={{ name: "Asha Verma", email: "asha@seller.example", role: "seller", orgRole: "owner" }} business={{ name: "Asha Traders Pvt Ltd", kyb: "approved" }} sandbox badges={{ "/approvals": 2 }}
      inbox={[{ id: "1", subject: "Offer ready", body: "A financier offered 90% advance.", at: new Date().toISOString() }]} tourSeen menuOpen={menu === "1"}
      companies={[{ id: "1", name: "Asha Traders Pvt Ltd", kind: "seller", active: true }, { id: "2", name: "Asha Foods", kind: "buyer", active: false }]}>
      <div className="page-in">
      <PageHead title="Every component of the app" sub="The website's language, built for dense data. Copy a pattern from here. This title is a long one: PageHead cuts it into short stepped lines." eyebrow="Design kit">
        <button className="btn btn-primary">Primary action</button>
        <button className="btn btn-ghost">Secondary</button>
      </PageHead>

      <LedgerRow label="Page head" sub="PageHead, at the top of this page">
        <KV rows={[["title", "Short titles (up to about 20 characters) stay on one line; longer ones break into up to three stepped lines"], ["sub", "One short line of text under the title"], ["back", "{ href, label }: a link in the rail instead of the eyebrow"], ["eyebrow", "A small label in the rail (a section name)"], ["children", "The page actions: buttons and downloads"]]} />
      </LedgerRow>

      <LedgerRow label="Type" sub="t-display, t-title, t-label, body, t-num">
        <Spec name=".t-display (page titles; clamp 34px to 84px, weight 500, line-height .88)"><p className="t-display">Invoice financing</p></Spec>
        <Spec name=".t-title (section labels, card titles)"><p className="t-title">Buyer-confirmed invoices</p></Spec>
        <Spec name=".t-label (12px, 600: labels, column heads, eyebrows)"><p className="t-label">Step 2 · Buyer confirms</p></Spec>
        <Spec name="Body 15px, muted, and faint"><p>Body text is fifteen pixels. <span className="text-muted">Muted text for support lines.</span> <span className="text-faint">Faint for the quietest labels.</span></p></Spec>
        <Spec name=".t-num (key figures, tabular)"><p className="t-num">₹82.4L</p></Spec>
        <Spec name="Links: .m-link (underline fills on hover), buttons-as-links"><p>Read the <a className="m-link" href="#">offer terms</a> before you accept. <a className="m-link" href="#" aria-current="page">Current</a></p></Spec>
      </LedgerRow>

      <LedgerRow label="Ledger rows" sub="LedgerRow / Panel">
        <p className="lr__lede" style={{ margin: 0 }}>A row puts its label in the left rail and its content in the wide column, under a black line that grows in. Panel is a LedgerRow with the same props plus title, sub, action and flush.</p>
      </LedgerRow>
      <LedgerRow eyebrow="Step 1" label="With an eyebrow" sub="A step number or kicker above the label">
        <p>Use eyebrow for numbers or small marks (the checklist uses a Ring).</p>
      </LedgerRow>
      <Panel title="With an action" sub="Short sub in the rail" action={<><button className="btn btn-ghost btn-sm">Export</button><button className="btn btn-primary btn-sm">Add</button></>}>
        <p>The action sits top right of the content column.</p>
      </Panel>
      <Panel title="With a long sub" sub="Anything longer than a short phrase moves above the content, in the wide column, so the rail never turns into a tall narrow paragraph of text.">
        <p>The body follows the lede.</p>
      </Panel>
      <Panel sub="No title: just content in the wide column"><p>A panel with no title leaves the rail empty.</p></Panel>

      <Panel title="Buttons" sub="Pill buttons, red wipe">
        <div className="grid gap-6">
          <Spec name="btn btn-primary / btn-ghost / btn-danger"><div className="flex flex-wrap items-center gap-3"><button className="btn btn-primary">Accept offer</button><button className="btn btn-ghost">Cancel</button><button className="btn btn-danger">Reject</button><button className="btn btn-primary" disabled>Disabled</button></div></Spec>
          <Spec name="btn-sm"><div className="flex flex-wrap items-center gap-3"><button className="btn btn-primary btn-sm">Approve</button><button className="btn btn-ghost btn-sm">Details</button><button className="btn btn-danger btn-sm">Reject</button><Downloads href="/api/export/invoices" label="Invoices" /></div></Spec>
          <Spec name="m-icon (round icon button) and m-btn-3 (bar pills)"><div className="flex flex-wrap items-center gap-3"><button className="m-icon" aria-label="Search"><Icon name="search" /></button><button className="m-icon m-icon--sm" aria-label="Add"><Icon name="plus" className="h-4 w-4" /></button><button className="m-btn-3">Menu</button><button className="m-btn-3 m-btn-3--ghost">Log in</button></div></Spec>
          <Spec name="Popover form (Pop + PopField), top layer, never clipped"><Pop id="kit-pop" label="Reject invoice"><form className="grid gap-4"><PopField label="Reason"><input className="field" name="reason" /></PopField><button className="btn btn-primary btn-sm justify-self-start">Reject</button></form></Pop></Spec>
          <Spec name="Dialog (client)"><DialogDemo /></Spec>
        </div>
      </Panel>

      <Panel title="Status" sub="Dot and label, never colour chips">
        <div className="grid gap-6">
          <Spec name="StatusPill: black dot = done, ring = pending, red = needs attention, dashed = unknown"><div className="flex flex-wrap gap-x-8 gap-y-3">{STATUSES.map((s) => <StatusPill key={s} status={s} />)}</div></Spec>
          <Spec name="StatusDot with your own label"><div className="flex flex-wrap gap-x-8 gap-y-3"><StatusDot tone="done">Verified</StatusDot><StatusDot tone="wait">In review</StatusDot><StatusDot tone="bad">Action needed</StatusDot><StatusDot tone="none">Not started</StatusDot></div></Spec>
          <Spec name="Pill (outlined tag): neutral, good, warn, bad"><div className="flex flex-wrap gap-3"><Pill>Draft</Pill><Pill tone="good">Active</Pill><Pill tone="warn">2 waiting</Pill><Pill tone="bad">SLA missed</Pill></div></Spec>
          <Spec name="Notice: info, good, warn, bad"><div className="grid gap-3"><Notice>We email you when it is ready.</Notice><Notice tone="good">Your business is verified.</Notice><Notice tone="warn">Two approvals are waiting.</Notice><Notice tone="bad">The payout failed. Retry or investigate.</Notice></div></Spec>
        </div>
      </Panel>

      <Panel title="Key figures" sub="Stat, StatGrid">
        <div className="grid gap-8">
          <StatGrid>
            <Stat hero label="Available credit" value="₹82.4L" note="of ₹1 Cr limit" href="#" />
            <Stat label="Outstanding" value="₹17.6L" note="across 4 invoices" href="#" />
            <Stat label="Financed to date" value="₹1.4Cr" note="+12% vs last month" tone="good" />
            <Stat label="Overdue" value="1" note="Needs attention" tone="bad" />
          </StatGrid>
          <StatGrid>
            <Stat label="Awaiting approval" value="2" note="second person must approve" tone="warn" />
            <Stat label="Capital deployed" value="71%" note="₹3.5Cr of ₹5Cr" />
            <Stat label="Median to cash" value="3.2 h" />
          </StatGrid>
        </div>
      </Panel>

      <Panel title="Tables" sub="DataTable in a flush panel" flush action={<Downloads href="/api/export/invoices" />}>
        <DataTable
          rows={rows} rowKey={(r) => r.id}
          cols={[
            { h: "Invoice", cell: (r) => r.no },
            { h: "Buyer", cell: (r) => r.buyer },
            { h: "Due", cell: (r) => r.due },
            { h: "Amount", align: "right", cell: (r) => r.amount },
            { h: "Status", cell: (r) => <StatusPill status={r.status} /> },
            { h: "", align: "right", cell: (r) => <Pop id={`kit-row-${r.id}`} label="Reject" cls="btn btn-ghost btn-sm"><p>Row actions open in a popover.</p></Pop> },
          ]}
        />
      </Panel>
      <Panel title="Empty table" flush><DataTable rows={[] as typeof rows} rowKey={(r) => r.id} cols={[{ h: "Invoice", cell: (r) => r.no }]} empty="No invoices yet. Upload your first one." /></Panel>
      <Panel title="Raw table" sub="Plain <table> inside a page gets the same style">
        <table><thead><tr><th>Grade</th><th className="text-right">Share</th></tr></thead><tbody><tr><td>A</td><td className="text-right">42%</td></tr><tr><td>B</td><td className="text-right">35%</td></tr></tbody></table>
      </Panel>

      <Panel title="Forms" sub="Underline fields, square checkboxes">
        <div className="grid max-w-3xl gap-x-8 gap-y-6 sm:grid-cols-2">
          <Field label="Company name"><input className="field" name="name" defaultValue="Asha Traders Pvt Ltd" /></Field>
          <Field label="Work email" hint="We send the code here."><input className="field" type="email" name="email" placeholder="you@company.com" /></Field>
          <Field label="Amount"><input className="field" type="number" name="amount" defaultValue={1200000} /></Field>
          <Field label="Due date"><input className="field" type="date" name="due" /></Field>
          <Field label="Risk grade"><select className="field" name="grade" defaultValue="B"><option>A</option><option>B</option><option>C</option></select></Field>
          <Field label="Invoice file"><input className="field" type="file" name="file" /></Field>
          <Field label="Notes" className="sm:col-span-2"><textarea className="field" name="notes" rows={3} placeholder="Anything we should know" /></Field>
          <fieldset className="sm:col-span-2"><legend className="t-label mb-2">Notify me about</legend>
            <div className="flex flex-wrap gap-x-8 gap-y-2"><label className="flex items-center gap-2"><input type="checkbox" defaultChecked /> Offers</label><label className="flex items-center gap-2"><input type="checkbox" /> Payouts</label><label className="flex items-center gap-2"><input type="radio" name="r" defaultChecked /> Email</label><label className="flex items-center gap-2"><input type="radio" name="r" /> SMS</label></div>
          </fieldset>
          <div className="sm:col-span-2"><FormDemo /></div>
        </div>
      </Panel>

      <Panel title="Tabs, key values, review card, empty state">
        <div className="grid gap-9">
          <Tabs items={[{ href: "#a", label: "Open", active: true, count: 4 }, { href: "#b", label: "Closed", active: false, count: 12 }, { href: "#c", label: "All", active: false }]} />
          <KV cols={2} rows={[["Invoice", "INV-2049"], ["Buyer", "Big Corp Ltd"], ["Amount", "₹7,10,000"], ["Advance", "₹6,39,000 (90%)"], ["Due", "13 Dec 2026"], ["Status", <StatusPill key="s" status="pending" />]]} />
          <ReviewCard title="Acme Exports LLP" meta={<><span>KYB submitted 2 days ago</span><StatusPill status="under_review" /></>} aside={<span className="t-title">₹12.5L</span>} actions={<div className="flex gap-3"><button className="btn btn-primary btn-sm">Approve</button><button className="btn btn-ghost btn-sm">Request info</button></div>}>
            Director and bank account checks passed. The registered address needs a utility bill.
          </ReviewCard>
          <EmptyState icon="invoice" title="No invoices yet">Upload your first invoice to get an offer in minutes.</EmptyState>
          <Empty>Nothing waiting for you.</Empty>
        </div>
      </Panel>

      <Panel title="Charts" sub="Bars, rings and lines draw on scroll">
        <div className="grid gap-12">
          <Spec name="Bars (black, red marker on the highlight, hatch for zero)"><Bars data={days} format={(n) => `₹${n}L`} /></Spec>
          <Spec name="HBars (a row can take a red tone)"><HBars rows={[{ label: "Uploaded", value: 48 }, { label: "Confirmed", value: 41, note: "85%" }, { label: "Funded", value: 33, note: "80%" }, { label: "Disputed", value: 5, tone: "var(--color-p-600)" }]} /></Spec>
          <Spec name="Donut"><Donut slices={[{ label: "Current", value: 70 }, { label: "1–30 days", value: 18 }, { label: "31–60 days", value: 8 }, { label: "90+", value: 4, color: "var(--c5)" }]} center="96%" sub="on time" format={(n) => `${n}%`} /></Spec>
          <Spec name="LineChart"><LineChart format={(n) => n.toFixed(1)} labels={trend.map((_, i) => `D${i + 1}`)} series={[{ name: "This period", points: trend }, { name: "Previous", points: trend.map((p) => p * 0.9), dashed: true }]} /></Spec>
          <Spec name="Sparkline and Ring"><div className="flex flex-wrap items-center gap-10"><div className="w-60"><p className="t-num">91%</p><Sparkline points={trend} /></div><Ring value={3} max={4} size={96} label="3/4" /><Ring value={0.4} size={56} /></div></Spec>
        </div>
      </Panel>

      <NextSteps steps={sellerSteps({ kyb: "approved", buyer: true, invoice: false, funded: false })} title="Checklist (the month board)" />

      <Panel title="Thread" sub="Customer, staff, internal, system"><Thread messages={thread} who={(m) => (m.authorRole === "system" ? "System" : m.authorRole === "ops" ? "Operations" : "Asha Verma")} /></Panel>

      <Panel title="Motion" sub="Scroll-triggered, never required">
        <div className="grid gap-8">
          <Spec name="LineReveal (lines in a mask, stepped indent) · Reveal (fade-up) · Rule (growing line)">
            <LineReveal as="p" className="t-display" lines={["Every amount", "is booked twice."]} />
            <Rule className="mt-8" />
            <Reveal className="mt-6 max-w-md text-muted" delay={150}>Reveal fades its children up as they enter the viewport. Under reduced motion, and before JavaScript runs, everything is simply visible.</Reveal>
          </Spec>
        </div>
      </Panel>

      <Panel title="Old layouts" sub="What unconverted pages look like">
        <p className="mb-4 text-muted">Panels placed in a grid stack with no rail, and loose blocks line up with the wide column. Convert them to the patterns above.</p>
      </Panel>
      <div className="grid gap-4 xl:grid-cols-2"><Panel title="Panel in a grid"><p>No rail here.</p></Panel><Panel title="Another"><p>Stacked label above content.</p></Panel></div>
      <div className="mt-4 rounded-card bg-card p-5 shadow-card">A loose old-style card: square grey, no shadow, aligned to the wide column.</div>

      <Panel title="Rules of the road">
        <ul className="grid max-w-3xl gap-2 text-[15px]">
          <li>Build pages from PageHead, Panel (flush for tables), DataTable, Stat/StatGrid, KV, Field, Notice, EmptyState, StatusPill.</li>
          <li>Status is a dot and a label (StatusPill / StatusDot), never a green or amber chip.</li>
          <li>No rounded-* (except rounded-full for dots), no shadow-*, no coloured callout backgrounds (bg-p-100, bg-g-100, bg-s-100, bg-i-100).</li>
          <li>Text: t-display for titles (PageHead does it), t-title for card titles, t-label for labels and column heads.</li>
        </ul>
      </Panel>
      </div>
    </AppShell>
  );
}
