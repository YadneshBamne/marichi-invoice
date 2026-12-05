import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { businesses, buyerInvites, buyerSellerRelationships } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { assertCan, can } from "@/server/permissions";
import { linkBuyer } from "@/server/relationships/service";
import { linkForeignBuyer } from "@/server/crossborder/service";
import { invitationsFor, respondInvite } from "@/server/scf/service";
import { formatMoney } from "@/lib/money";
import { attempt } from "../../financier/attempt";
import { DataTable, Field, Notice, PageHead, Panel, StatusPill } from "@/components/ui/page";
import { market } from "@/lib/countries";

const Form = z.object({
  buyerGstin: z.string().min(15),
  buyerName: z.string().trim().max(120).optional(),
  buyerEmail: z.email(),
  creditTermsDays: z.coerce.number().int().min(1).max(365),
});

async function add(fd: FormData) {
  "use server";
  const u = await requireUser(["seller"]);
  assertCan(u, "buyer.invite");
  await attempt("/seller/buyers", async () => {
    const r = await linkBuyer(db, { sellerId: u.businessId!, ...Form.parse(Object.fromEntries(fd)) });
    return r.linked ? (r.pending ? "Buyer added. You can upload invoices now; the buyer is verified when their contact confirms the first one." : "Buyer linked.") : "Buyer invited. They are linked once they are verified.";
  });
}

async function answerInvite(fd: FormData) {
  "use server";
  const u = await requireUser(["seller"]);
  assertCan(u, "programme.join");
  await respondInvite(db, { id: u.id, role: u.role, businessId: u.businessId }, z.uuid().parse(fd.get("programmeId")), fd.get("action") === "accept", new Date(), fd.get("terms") === "on");
  revalidatePath("/seller/buyers");
}

async function addOverseas(fd: FormData) {
  "use server";
  const u = await requireUser(["seller"]);
  assertCan(u, "buyer.invite");
  const f = z.object({ country: z.string().length(2), taxId: z.string().min(4), buyerEmail: z.email(), creditTermsDays: z.coerce.number().int().min(1).max(365) }).parse(Object.fromEntries(fd));
  await attempt("/seller/buyers", async () => { await linkForeignBuyer(db, { sellerId: u.businessId!, ...f }); return "Overseas buyer added."; });
}

const input = "field font-normal";
export default async function Buyers({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const q = await searchParams;
  const u = await requireUser(["seller"]);
  const [programmes, linked, invited] = await Promise.all([
    invitationsFor(db, u.businessId!),
    db.select({ name: businesses.legalName, gstin: businesses.gstin, days: buyerSellerRelationships.creditTermsDays })
      .from(buyerSellerRelationships).innerJoin(businesses, eq(businesses.id, buyerSellerRelationships.buyerId)).where(eq(buyerSellerRelationships.sellerId, u.businessId!)),
    db.select().from(buyerInvites).where(eq(buyerInvites.sellerId, u.businessId!)),
  ]);
  const waiting = invited.filter((i) => i.status === "pending");
  const rows = [
    ...linked.map((b) => ({ key: b.gstin ?? b.name, name: b.name, gstin: b.gstin ?? "", days: b.days as number | null, status: "linked" as const })),
    ...waiting.map((i) => ({ key: i.id, name: i.buyerEmail, gstin: i.buyerGstin, days: null as number | null, status: "invited" as const })),
  ];

  return (
    <>
      {q.ok && <div className="mb-4"><Notice tone="good">{q.ok}</Notice></div>}
      {q.error && <div className="mb-4"><Notice tone="bad">{q.error}</Notice></div>}
      <PageHead title="Buyers" sub="The companies that owe you money. A buyer must be linked and verified before their invoices can be financed." />
      {programmes.length > 0 && (
        <Panel title="Supplier finance programmes" sub="A buyer that runs a programme finances your invoices on its credit, usually at a lower rate than your own." className="mb-5" flush>
          <DataTable rows={programmes} rowKey={(p) => p.s.id}
            cols={[
              { h: "Buyer", cell: (p) => <>{p.buyer}<span className="block text-xs font-normal text-muted">{p.p.name}</span></> },
              { h: "Price", align: "right", cell: (p) => `${(p.p.discountBps ?? 0) / 100}% a year` },
              { h: "Advance", align: "right", cell: (p) => `${(p.p.advanceBps ?? 0) / 100}%` },
              { h: "Programme limit", align: "right", cell: (p) => formatMoney(p.p.limit) },
              { h: "Status", cell: (p) => <StatusPill status={p.s.status === "active" ? "approved" : "pending"} label={p.s.status === "active" ? "Joined" : "Invited"} /> },
              { h: "", align: "right", cell: (p) => p.s.status === "invited" && can(u, "programme.join") && (
                <form action={answerInvite} className="inline-flex flex-wrap items-center justify-end gap-2"><input type="hidden" name="programmeId" value={p.p.id} /><label className="flex items-center gap-1.5 text-xs text-muted"><input name="terms" type="checkbox" />I accept the programme terms</label><button name="action" value="accept" className="btn btn-primary btn-sm">Join</button><button name="action" value="decline" className="btn btn-ghost btn-sm">Decline</button></form>
              ) },
            ]} />
        </Panel>
      )}
      <div className="grid gap-5 xl:grid-cols-[1fr_22rem]">
        <Panel title="Linked and invited" sub={`${linked.length} linked, ${waiting.length} waiting`} flush>
          <DataTable rows={rows} rowKey={(r) => r.key} empty="No buyers yet. Add your first one."
            cols={[
              { h: "Buyer", cell: (r) => r.name },
              { h: market().ids.taxReg.label, cell: (r) => <span className="font-mono text-[13px] font-normal text-muted">{r.gstin}</span> },
              { h: "Credit terms", align: "right", cell: (r) => (r.days ? `${r.days} days` : <span className="text-faint">-</span>) },
              { h: "Status", cell: (r) => (r.status === "linked" ? <StatusPill status="approved" label="Linked" /> : <StatusPill status="pending" label="Invited, not verified yet" />) },
            ]} />
        </Panel>

        {!can(u, "buyer.invite") ? <Notice tone="warn">Your role can view buyers but not link them.</Notice> : (
          <Panel title="Add a buyer">
            <form action={add} className="space-y-4">
              <Field label={`Buyer ${market().ids.taxReg.label}`} hint={market().ids.taxReg.hint}><input name="buyerGstin" required className={input} /></Field>
              <Field label="Buyer company name" hint="Needed the first time, if the buyer is not on MarichiInvoice yet."><input name="buyerName" className={input} /></Field>
              <Field label="Email of the person who confirms your invoices" hint="At the buyer, such as accounts payable. They confirm each invoice from an emailed link; they do not need an account."><input name="buyerEmail" type="email" required className={input} /></Field>
              <Field label="Credit terms (days)"><input name="creditTermsDays" type="number" defaultValue={60} className={input} /></Field>
              <button className="btn btn-primary w-full">Add buyer</button>
              <p className="text-xs text-muted">You can upload invoices straight away. The buyer is verified when their contact confirms the first one.</p>
            </form>
            {u.apps.has("cross-border") && (
              <details className="mt-5 border-t border-hair pt-4">
                <summary className="cursor-pointer text-sm font-semibold text-p-700">Overseas buyer</summary>
                <form action={addOverseas} className="mt-3 space-y-4">
                  <Field label="Country (two-letter code)"><input name="country" required maxLength={2} placeholder="US" className={`${input} uppercase`} /></Field>
                  <Field label="Tax or registration number"><input name="taxId" required className={input} /></Field>
                  <Field label="Their accounts-payable email"><input name="buyerEmail" type="email" required className={input} /></Field>
                  <Field label="Credit terms (days)"><input name="creditTermsDays" type="number" defaultValue={60} className={input} /></Field>
                  <button className="btn btn-ghost w-full">Add overseas buyer</button>
                </form>
              </details>
            )}
          </Panel>
        )}
      </div>
    </>
  );
}
