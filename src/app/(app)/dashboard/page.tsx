import { redirect } from "next/navigation";
import { db } from "@/server/db/client";
import { requireUser } from "@/server/rbac";
import { buyerDashboard, sellerDashboard } from "@/server/reports/dashboards";
import { Empty, PageHead, Stat, StatGrid } from "@/components/ui/cards";
import { Panel } from "@/components/ui/page";
import { dealFlow, earnings, portfolio, position } from "@/server/marketplace/service";
import { listLimits, profileOf } from "@/server/marketplace/financier";
import { financierSteps } from "@/lib/next-steps";
import { NextSteps } from "@/components/dashboards/next-steps";
import { formatCompactMoney } from "@/lib/money";
import Link from "next/link";
import { BuyerDashboardView, SellerDashboardView } from "@/components/dashboards/views";

export const metadata = { title: "Dashboard" };

export default async function Dashboard() {
  const u = await requireUser();
  if (["ops", "admin", "compliance"].includes(u.role)) redirect("/admin");
  const first = u.name.split(" ")[0];
  const company = u.biz?.displayName ?? u.biz?.legalName;
  const exports = u.apps.has("exports");
  if (u.role === "buyer") return <BuyerDashboardView d={await buyerDashboard(db, u.businessId!)} first={first} company={company} exports={exports} />;
  if (u.role === "financier") {
    const [pos, earn, deals, book, prof, limits] = await Promise.all([position(db, u.businessId!), earnings(db, u.businessId!), dealFlow(db, u.businessId!), portfolio(db, u.businessId!), profileOf(db, u.businessId!), listLimits(db, u.businessId!)]);
    const late = book.filter((r) => r.dpd > 0 && r.outstandingPrincipal > 0n).length;
    return (
      <>
        <PageHead title={`Hello, ${first}`} sub={`${company ? company + " · " : ""}Your funds, your deals and what they have earned.`} />
        <NextSteps steps={financierSteps({ kyb: u.biz?.kybStatus ?? "draft", application: prof?.status ?? null, limits: limits.length > 0, funded: pos.funds > 0n, deployed: book.length > 0 })} />
        <Panel title="At a glance" sub="Today">
          <StatGrid tour="kpis">
            <Stat hero label="Available to bid" value={formatCompactMoney(pos.available)} note={`${formatCompactMoney(pos.funds)} in escrow`} href="/financier/statement" />
            <Stat label="Deployed" value={formatCompactMoney(pos.deployed)} note={`${book.filter((r) => r.outstandingPrincipal > 0n).length} invoices outstanding`} href="/financier/portfolio" />
            <Stat label="Earned" value={formatCompactMoney(earn.earned)} note="beyond principal" tone="good" />
            <Stat label="Open deals" value={String(deals.length)} note={late ? `${late} of yours past due` : "waiting for a bid"} tone={late ? "bad" : undefined} href="/financier/deals" />
          </StatGrid>
        </Panel>
        {prof?.status === "suspended" ? <Panel title="Access suspended"><Empty>Your financier access is suspended. Contact our team.</Empty></Panel> : null}
        {prof?.status === "approved" && pos.funds === 0n && pos.deployed === 0n ? (
          <Panel title="Add funds"><Empty>Transfer to the escrow account and tell our operations team the bank reference. Once recorded, your balance appears here and you can <Link className="m-link" href="/financier/deals">start bidding</Link>.</Empty></Panel>
        ) : null}
      </>
    );
  }
  return <SellerDashboardView d={await sellerDashboard(db, u.businessId!)} first={first} company={company} exports={exports} />;
}
