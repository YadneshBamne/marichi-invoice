import Link from "next/link";
import { ESCALATION_MATRIX, grievanceOfficer, isGrievanceConfigured, ombudsman } from "@/lib/grievance";
import { Facts } from "@/components/flow/facts";
import { PublicPage } from "@/components/flow/frame";
import { LedgerRow } from "@/components/ui/ledger";
import { Notice, PageHead } from "@/components/ui/page";

// Public on purpose: the grievance officer's details and the escalation path must be disclosed to everyone (PRD Module 16).
export const metadata = { title: "Grievance redressal" };

export default function Grievance() {
  const o = grievanceOfficer();
  const om = ombudsman();
  return (
    <PublicPage>
      <PageHead title="Grievance redressal" eyebrow="Company" sub="If something has gone wrong, here is who to tell and what happens next.">
        <Link className="btn btn-primary" href="/support">Raise a grievance</Link>
      </PageHead>
      {!isGrievanceConfigured() && process.env.NODE_ENV === "production" && (
        <LedgerRow label="Not configured">
          <Notice tone="bad">Grievance officer details are not configured. Set the GRIEVANCE_OFFICER_* environment variables before launch.</Notice>
        </LedgerRow>
      )}

      <LedgerRow label="Grievance officer" sub="Who to write to">
        <div className="max-w-3xl"><Facts rows={[["Name", o.name], ["Email", o.email], ["Phone", o.phone], ["Address", o.address]]} /></div>
      </LedgerRow>

      <LedgerRow label="How we handle complaints" sub="The escalation path">
        <ol className="rows max-w-3xl">
          {ESCALATION_MATRIX.map((s, i) => (
            <li key={s.level} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="grid grid-cols-[3.5rem_minmax(0,1fr)] items-baseline gap-x-4 py-5">
              <span className="t-title text-faint tabular-nums">{String(s.level).padStart(2, "0")}</span>
              <span><b className="block">{s.who}</b><span className="mt-0.5 block text-[14.5px] text-muted">{s.within}</span></span>
            </li>
          ))}
        </ol>
      </LedgerRow>

      <LedgerRow label="Ombudsman" sub="If we cannot resolve it">
        <p className="max-w-[62ch] text-[15.5px] leading-relaxed text-muted">You can approach the {om.name} ({om.url}) {om.when}.</p>
      </LedgerRow>
    </PublicPage>
  );
}
