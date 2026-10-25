import { z } from "zod";
import { db } from "@/server/db/client";
import { requireUser } from "@/server/rbac";
import { assertCan, can } from "@/server/permissions";
import { applyForProgramme, inviteSuppliers, programmeReport, removeSupplier } from "@/server/scf/service";
import { docText, programmeTerms } from "@/server/agreements/templates";
import { DataTable, EmptyState, Field, Notice, PageHead, Panel, StatusPill } from "@/components/ui/page";
import { Stat, StatGrid } from "@/components/ui/cards";
import { formatMoney, rupeesToPaise } from "@/lib/money";
import { attempt } from "../../financier/attempt";
import { market } from "@/lib/countries";

export const metadata = { title: "Supplier finance" };
const PATH = "/buyer/programme";
const input = "field font-normal";
const WORDS: Record<string, string> = { invited: "invited", already: "already invited", not_found: "not on MarichiInvoice", not_verified: "not verified yet", invalid: `not a valid ${market().ids.taxReg.label}`, self: `your own ${market().ids.taxReg.label}` };

async function apply(fd: FormData) {
  "use server";
  const u = await requireUser(["buyer"]);
  await attempt(PATH, async () => {
    assertCan(u, "programme.manage");
    const f = z.object({ name: z.string().min(2).max(80), limit: z.string() }).parse(Object.fromEntries(fd));
    await applyForProgramme(db, { id: u.id, role: u.role, businessId: u.businessId }, { name: f.name, limit: rupeesToPaise(f.limit), acceptTerms: fd.get("terms") === "on" });
    return "Sent to our credit team. You will be told when it is approved, with your limit and price.";
  });
}
async function invite(fd: FormData) {
  "use server";
  const u = await requireUser(["buyer"]);
  await attempt(PATH, async () => {
    assertCan(u, "programme.manage");
    const raw = String(fd.get("gstins") ?? "").split(/[\s,;]+/);
    const r = await inviteSuppliers(db, { id: u.id, role: u.role, businessId: u.businessId }, raw);
    const by = new Map<string, string[]>();
    for (const x of r) by.set(x.result, [...(by.get(x.result) ?? []), x.gstin]);
    return [...by.entries()].map(([k, v]) => `${v.length} ${WORDS[k]}${k === "invited" || k === "already" ? "" : ` (${v.slice(0, 3).join(", ")}${v.length > 3 ? "…" : ""})`}`).join("; ") + ".";
  });
}
async function remove(fd: FormData) {
  "use server";
  const u = await requireUser(["buyer"]);
  await attempt(PATH, async () => {
    assertCan(u, "programme.manage");
    await removeSupplier(db, { id: u.id, role: u.role, businessId: u.businessId }, z.uuid().parse(fd.get("programmeId")), z.uuid().parse(fd.get("sellerId")));
    return "Supplier removed from the programme.";
  });
}

export default async function Programme({ searchParams }: { searchParams: Promise<{ ok?: string; error?: string }> }) {
  const u = await requireUser(["buyer"]);
  const q = await searchParams;
  const may = can(u, "programme.manage");
  const r = await programmeReport(db, u.businessId!);
  const banner = (<>
    {q.ok && <div className="mb-6"><Notice tone="good">{q.ok}</Notice></div>}
    {q.error && <div className="mb-6"><Notice tone="bad">{q.error}</Notice></div>}
    {!may && <div className="mb-6"><Notice tone="warn">Running a programme commits the company. Ask an approver or the owner.</Notice></div>}
  </>);

  if (!r) return (
    <>
      <PageHead title="Supplier finance" sub="Let your suppliers get paid early against invoices you have approved, priced on your credit rather than theirs." />
      {banner}
      <Panel title="How it works">
        <ol className="rows max-w-3xl">
          {[
            "Apply with the limit you want. Our credit team sets the limit and a yearly price from your credit.",
            `Invite your suppliers by ${market().ids.taxReg.label}, in bulk. Each one chooses whether to join.`,
            "Their invoices that you confirm are offered financing at your price, up to the limit.",
            "You pay on the due date as usual. The programme page shows what is due when.",
          ].map((t, i) => <li key={i} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="rows__a !items-start !justify-start gap-6"><span className="t-label w-8 shrink-0 pt-0.5 text-faint">0{i + 1}</span><span>{t}</span></li>)}
        </ol>
      </Panel>
      {may && (
        <Panel title="Apply for a programme">
          <form action={apply} className="grid max-w-2xl gap-6">
            <Field label="Programme name"><input name="name" required defaultValue="Supplier programme" className={input} /></Field>
            <Field label={`Limit you want (${market().currency.symbol})`}><input name="limit" inputMode="decimal" required placeholder="e.g. 5,00,00,000" className={input} /></Field>
            <details className="text-[14px] text-muted"><summary className="cursor-pointer"><span className="m-link">Programme terms</span></summary><ol className="mt-3 list-decimal space-y-2 pl-5">{programmeTerms().blocks.flatMap((b) => ("ol" in b ? b.ol.map((r) => r.map((x) => (typeof x === "string" ? x : x.b)).join("")) : [])).map((t, i) => <li key={i}>{t}</li>)}</ol></details>
            <label className="flex items-start gap-3 text-[14px]"><input name="terms" type="checkbox" required className="mt-0.5" />I have read the programme terms and accept them for {u.biz?.displayName ?? u.biz?.legalName ?? "my company"}.</label>
            <div><button className="btn btn-primary">Apply</button></div>
          </form>
        </Panel>
      )}
    </>
  );

  const { prog } = r;
  if (prog.status === "requested") return (
    <>
      <PageHead title="Supplier finance" sub={prog.name} />
      {banner}
      <EmptyState icon="clock" title="Waiting for our credit team">You asked for a limit of {formatMoney(prog.requestedLimit)}. We will set your limit and price and let you know.</EmptyState>
    </>
  );

  const active = r.suppliers.filter((s) => s.s.status === "active").length;
  return (
    <>
      <PageHead title="Supplier finance" sub={`${prog.name} · priced at ${(prog.discountBps ?? 0) / 100}% a year, advancing ${(prog.advanceBps ?? 0) / 100}% of each invoice`}>
        {prog.status === "paused" && <StatusPill status="pending" label="Paused" />}
      </PageHead>
      {banner}
      <Panel title="At a glance" sub="Programme">
        <StatGrid>
          <Stat hero label="Limit" value={formatMoney(prog.limit)} note={`${formatMoney(prog.limit - r.used)} still available`} />
          <Stat label="In use" value={formatMoney(r.used)} note={`${prog.limit > 0n ? Number((r.used * 100n) / prog.limit) : 0}% of the limit`} />
          <Stat label="Suppliers" value={String(active)} note={`${r.suppliers.length - active} invited or inactive`} />
          <Stat label="Financed" value={formatMoney(r.financed)} note={r.summary} />
        </StatGrid>
      </Panel>

      <Panel title="Suppliers" flush>
        <DataTable rows={r.suppliers} rowKey={(s) => s.s.id} empty="No suppliers yet. Invite some."
          cols={[
            { h: "Supplier", cell: (s) => s.name },
            { h: market().ids.taxReg.label, cell: (s) => <span className="font-mono text-[13px] font-normal text-muted">{s.gstin}</span> },
            { h: "Status", cell: (s) => <StatusPill status={s.s.status === "active" ? "approved" : s.s.status === "invited" ? "pending" : "rejected"} label={s.s.status} /> },
            { h: "", align: "right", cell: (s) => may && ["active", "invited"].includes(s.s.status) && (
              <form action={remove}><input type="hidden" name="programmeId" value={prog.id} /><input type="hidden" name="sellerId" value={s.s.sellerId} /><button className="btn btn-ghost btn-sm">Remove</button></form>
            ) },
          ]} />
      </Panel>
      {may && prog.status === "active" && (
        <Panel title="Invite suppliers" sub={`Paste ${market().ids.taxReg.label}s, one per line or separated by commas.`}>
          <form action={invite} className="grid max-w-2xl gap-6">
            <label className="block"><span className="t-label">{market().ids.taxReg.label}s</span><textarea name="gstins" required rows={6} placeholder={"27AAAAA1111A1Z5\n29BBBBB2222B1Z5"} className="field font-mono text-[14px] font-normal" /></label>
            <div><button className="btn btn-primary">Send invitations</button>
              <p className="mt-3 text-[13px] text-muted">Only suppliers already verified on MarichiInvoice can be invited. Invitations are not sent to anyone else.</p></div>
          </form>
        </Panel>
      )}

      <Panel title="Approved invoices" sub="Confirmed invoices from your programme suppliers" flush>
        <DataTable rows={r.feed} rowKey={(f) => f.i.id} empty="No approved invoices from programme suppliers yet."
          cols={[
            { h: "Invoice", cell: (f) => f.i.invoiceNumber },
            { h: "Supplier", cell: (f) => f.seller },
            { h: "Amount", align: "right", cell: (f) => formatMoney(f.i.amount) },
            { h: "Due", cell: (f) => f.i.dueDate },
            { h: "Financed", align: "right", cell: (f) => (f.o ? formatMoney(f.o.advanceAmount) : <span className="font-normal text-faint">not yet</span>) },
            { h: "Status", cell: (f) => <StatusPill status={f.i.status} /> },
          ]} />
      </Panel>
      <Panel title="Payment calendar" sub="What you will owe, by due date" flush>
        <DataTable rows={r.calendar} rowKey={(c) => c.date} empty="Nothing due."
          cols={[
            { h: "Due", cell: (c) => c.date },
            { h: "Invoices", align: "right", cell: (c) => c.count },
            { h: "Amount", align: "right", cell: (c) => formatMoney(c.due) },
          ]} />
      </Panel>
    </>
  );
}
