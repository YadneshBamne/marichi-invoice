import { currentDocuments } from "@/server/kyb/documents";
import { db } from "@/server/db/client";
import { Icon } from "@/components/ui/icons";
import { Notice, Panel, StatusDot } from "@/components/ui/page";
import { market } from "@/lib/countries";
import { uploadDocument } from "./actions";

const FIELD_LABEL: Record<string, string> = {
  taxId: "Tax number", legalName: "Name", tradeName: "Trade name", registeredOn: "Registered on", companyReg: "Registration number", incorporatedOn: "Incorporated on",
  udyam: "Udyam number", enterpriseType: "Type", bankAccount: "Account", bankCode: "Bank code", holderName: "Account holder",
};

/** The documents this country asks for, with what we read from each and anything we noticed. Staff see the same. */
export async function Documents({ businessId, error }: { businessId: string; error?: string }) {
  const docs = new Map((await currentDocuments(db, businessId)).map((d) => [d.kind, d]));
  const today = new Date().toISOString().slice(0, 10);
  return (
    <Panel title="Documents" sub="Upload a clear PDF, PNG or JPG of each document (up to 4 MB). We read it to save typing and to spot differences from what you declared; a person reviews everything.">
      {error && <div role="alert" className="mb-6 max-w-3xl"><Notice tone="bad">{error}</Notice></div>}
      <ul className="rows max-w-3xl">
        {market().documents.map((s, i) => {
          const d = docs.get(s.kind);
          const expired = d?.validUntil && d.validUntil < today;
          return (
            <li key={s.kind} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="py-6">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                <b>{s.label}</b>
                <span className={`pill ${s.required ? "" : "pill--neutral"}`}>{s.required ? "Required" : "Optional"}</span>
                {d && !expired && <StatusDot tone="done"><span className="t-label">Uploaded</span></StatusDot>}
                {expired && <StatusDot tone="bad"><span className="t-label">Expired</span></StatusDot>}
              </div>
              {d && (
                <div className="mt-3 text-[14px] text-muted">
                  <p>{d.filename}{d.validUntil ? ` · valid until ${d.validUntil}` : ""}</p>
                  {d.reading === "unreadable" && <p>We could not read this file. A person will look at it.</p>}
                  {!!d.extracted && Object.keys(d.extracted as object).length > 0 && (
                    <p className="mt-1">Read from it: {Object.entries(d.extracted as Record<string, string>).map(([k, v]) => `${FIELD_LABEL[k] ?? k}: ${v}`).join(" · ")}</p>
                  )}
                  {d.flags.map((f) => <p key={f} className="mt-1.5 flex items-start gap-2 text-r-600"><Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />{f}</p>)}
                </div>
              )}
              <form action={uploadDocument} className="mt-4 flex flex-wrap items-end gap-x-8 gap-y-4">
                <input type="hidden" name="kind" value={s.kind} />
                <label className="block min-w-0 flex-1 basis-60"><span className="t-label">{d ? "Replace with a newer file" : "Choose a file"}</span>
                  <input name="file" type="file" required accept="application/pdf,image/png,image/jpeg" className="field mt-1" /></label>
                {s.expires && <label className="block"><span className="t-label">Valid until</span><input name="validUntil" type="date" required className="field mt-1" /></label>}
                <button className="btn btn-ghost btn-sm">{d ? "Replace" : "Upload"}</button>
              </form>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}
