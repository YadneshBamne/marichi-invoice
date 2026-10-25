import Link from "next/link";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db/client";
import { requireUser } from "@/server/rbac";
import { addCaseNote, assignCase, fileStr, listCases, resolveCase } from "@/server/fraud/service";
import { EmptyState, KV, PageHead, Panel, StatusDot, StatusPill, Tabs, type Dot } from "@/components/ui/page";
import { formatMoney } from "@/lib/money";

export const metadata = { title: "Fraud cases" };

const act = z.object({
  caseId: z.uuid(),
  action: z.enum(["assign", "note", "clear", "fraud", "file_str"]),
  note: z.string().default(""),
});

async function handle(fd: FormData) {
  "use server";
  const u = await requireUser(["ops", "compliance", "admin"]);
  const f = act.parse(Object.fromEntries(fd));
  const staff = { id: u.id, role: u.role };
  if (f.action === "assign") await assignCase(db, f.caseId, staff);
  else if (f.action === "note") await addCaseNote(db, f.caseId, staff, f.note);
  else if (f.action === "file_str") await fileStr(db, { caseId: f.caseId, reference: f.note, staff });
  else await resolveCase(db, { caseId: f.caseId, staff, outcome: f.action === "clear" ? "cleared" : "confirmed_fraud", note: f.note });
  revalidatePath("/admin/fraud");
}

const ago = (d: Date) => { const h = Math.floor((Date.now() - d.getTime()) / 3_600_000); return h < 1 ? "just now" : h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`; };
/** Severity as a dot and a word: red for high, a ring for medium, dashed for low. */
const SEV: Record<string, Dot> = { high: "bad", medium: "wait", low: "none" };
const Sev = ({ level }: { level: string }) => <StatusDot tone={SEV[level] ?? "none"}><span className="capitalize">{level}</span></StatusDot>;

export default async function FraudQueue({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const u = await requireUser(["ops", "compliance", "admin"]);
  const status = (await searchParams).status === "closed" ? "closed" : "open";
  const cases = await listCases(db, status);
  const canResolve = ["compliance", "admin"].includes(u.role);

  return (
    <>
      <PageHead title="Fraud and compliance cases" sub="An open case freezes its invoice until a reviewer clears it or confirms fraud.">
        <Tabs items={[{ href: "?status=open", label: "Open", active: status === "open" }, { href: "?status=closed", label: "Closed", active: status === "closed" }]} />
      </PageHead>
      {cases.length === 0 ? <Panel title={status === "open" ? "Open cases" : "Closed cases"}><EmptyState title={`No ${status} cases`}>{status === "open" ? "Nothing is flagged right now." : "Closed cases will be listed here."}</EmptyState></Panel> : (
        cases.map((c) => (
          <Panel key={c.id} title={<span className="capitalize">{c.ruleTriggered.replaceAll("_", " ")}</span>} sub={`Opened ${ago(c.createdAt)}`}
            action={<><Sev level={c.severity} />{c.assignedTo && <StatusDot tone="done">Assigned</StatusDot>}{c.invoice && c.status === "open" && <StatusPill status="failed" label="invoice frozen" />}</>}>
            <KV rows={[
              ...(c.invoice ? [["Invoice", `${c.invoice.number} · ${formatMoney(c.invoice.amount)}`], ["Parties", `${c.invoice.seller} → ${c.invoice.buyer}`], ["Invoice status", c.invoice.status.replaceAll("_", " ")]] as [string, string][] : []),
              ...(c.subjectName ? [["Subject", c.subjectName]] as [string, string][] : []),
              ...(c.status === "closed" ? [["Outcome", <b key="o" className="capitalize">{String(c.outcome).replaceAll("_", " ")}</b>], ["Resolution", c.resolution ?? ""]] as [string, React.ReactNode][] : []),
            ]} />
            {c.entityType === "business" && c.ruleTriggered === "kyb_aml_hit" && <p className="mt-4"><Link className="m-link" href="/admin/kyb">Resolve in the KYB review queue</Link></p>}
            {Array.isArray((c.details as { signals?: unknown[] } | null)?.signals) && (
              <div className="mt-6">
                <p className="t-label mb-3 text-faint">Why it was flagged{(c.details as { score?: number }).score !== undefined && ` (score ${(c.details as { score: number }).score})`}</p>
                <ul className="rows">
                  {((c.details as { signals: { rule: string; label: string; severity: string; score: number }[] }).signals).map((s) => (
                    <li key={s.rule} className="rows__a"><b className="font-semibold">{s.label}</b><span className="flex shrink-0 items-center gap-5"><Sev level={s.severity} /><span className="t-num text-[17px]">+{s.score}</span></span></li>
                  ))}
                </ul>
              </div>
            )}
            {c.details != null && !Array.isArray((c.details as { signals?: unknown[] }).signals) && <pre className="m-surface mt-6 overflow-x-auto p-4 text-xs text-muted">{JSON.stringify(c.details, null, 2)}</pre>}
            {c.notes.length > 0 && (<div className="mt-6"><p className="t-label mb-3 text-faint">Notes</p><ul className="rows">{c.notes.map((n) => <li key={n.id} className="rows__a text-muted">{n.note}</li>)}</ul></div>)}
            {c.status === "closed" && c.str && (
              <div className="m-surface mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
                <span className="flex items-center gap-3"><span className="t-label">STR</span><StatusPill status={c.str.status === "filed" ? "paid" : "pending"} label={c.str.status} />{c.str.reference && <span className="text-muted">{c.str.reference}</span>}</span>
                {c.str.status === "draft" && canResolve && (
                  <form action={handle} className="flex flex-wrap items-end gap-3">
                    <input type="hidden" name="caseId" value={c.id} />
                    <input name="note" placeholder="Regulator reference no." aria-label="Regulator reference no." required className="field-inline" />
                    <button name="action" value="file_str" className="btn btn-ghost btn-sm">Mark as filed</button>
                  </form>
                )}
              </div>
            )}
            {c.status === "open" && (
              <form action={handle} className="mt-6 flex flex-wrap items-end gap-x-4 gap-y-3 border-t border-hair pt-5">
                <input type="hidden" name="caseId" value={c.id} />
                <input name="note" placeholder="Note or resolution (required to resolve)" aria-label="Note or resolution" className="field-inline min-w-52 flex-1" />
                <button name="action" value="assign" formNoValidate className="btn btn-ghost btn-sm">Assign to me</button>
                <button name="action" value="note" className="btn btn-ghost btn-sm">Add note</button>
                {canResolve && c.ruleTriggered !== "kyb_aml_hit" && (<>
                  <button name="action" value="clear" className="btn btn-primary btn-sm">Clear and release</button>
                  <button name="action" value="fraud" className="btn btn-danger btn-sm">Confirm fraud</button>
                </>)}
              </form>
            )}
          </Panel>
        ))
      )}
    </>
  );
}
