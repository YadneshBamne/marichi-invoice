import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { recordConsent } from "@/server/underwriting/service";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { businesses } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { submitKyb, submitLightKyb } from "@/server/kyb/service";
import { submitForeignKyb } from "@/server/crossborder/service";
import { Steps } from "@/components/flow/steps";
import { LedgerRow } from "@/components/ui/ledger";
import { Field, Notice, PageHead, StatusDot } from "@/components/ui/page";
import { market } from "@/lib/countries";
import { Documents } from "./documents";

// The identifiers are checked against the country pack inside the service, so this only shapes the form data.
const Form = z.object({
  pan: z.string(),
  gstin: z.string().optional(),
  cin: z.string().optional(),
  udyam: z.string().optional(),
  uboName: z.string().min(2),
  uboDin: z.string().optional(),
  accountNumber: z.string(),
  ifsc: z.string(),
  holderName: z.string().min(2),
});

const CONSENT_TEXT =
  "I authorise Marichi Labs and its partners to obtain my and my business's credit information from credit bureaus for assessing financing eligibility.";

/** Bureau-pull consent must be captured (and kept) before any pull: PRD 12.5. */
async function captureConsent(fd: FormData, user: { id: string; businessId: string | null }) {
  if (fd.get("consent") !== "on") throw new Error("consent is required");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim();
  await recordConsent(db, { businessId: user.businessId!, userId: user.id, text: CONSENT_TEXT, ip });
}

async function submit(fd: FormData) {
  "use server";
  const user = await requireUser(["seller", "buyer", "financier"]);
  if (!user.businessId) throw new Error("no business linked");
  const f = Form.parse(Object.fromEntries(fd));
  await captureConsent(fd, user);
  await submitKyb(db, {
    businessId: user.businessId,
    pan: f.pan,
    gstin: f.gstin || undefined,
    cin: f.cin || undefined,
    udyam: f.udyam || undefined,
    // ponytail: single UBO at 100% in the form; multi-director entry when needed (PRD edge case).
    ubos: [{ name: f.uboName, din: f.uboDin || undefined, shareholdingBps: 10000 }],
    bank: { accountNumber: f.accountNumber, ifsc: f.ifsc, holderName: f.holderName },
  });
  revalidatePath("/onboarding");
}

async function submitLight(fd: FormData) {
  "use server";
  const user = await requireUser(["buyer"]);
  const f = z.object({ gstin: z.string().optional(), pan: z.string() }).parse(Object.fromEntries(fd));
  await captureConsent(fd, user);
  await submitLightKyb(db, { businessId: user.businessId!, pan: f.pan, gstin: f.gstin ?? "" });
  revalidatePath("/onboarding");
}

async function submitForeign(fd: FormData) {
  "use server";
  const user = await requireUser(["buyer"]);
  const f = z.object({ country: z.string().length(2), taxId: z.string().min(4) }).parse(Object.fromEntries(fd));
  await captureConsent(fd, user);
  await submitForeignKyb(db, { businessId: user.businessId!, ...f });
  revalidatePath("/onboarding");
}

const STAGES = ["Details", "Review", "Verified"];
const stageOf = (s: string) => (s === "approved" ? 2 : s === "under_review" || s === "submitted" ? 1 : 0);

export default async function Onboarding({ searchParams }: { searchParams: Promise<{ docError?: string }> }) {
  const q = await searchParams;
  const user = await requireUser();
  if (["ops", "compliance", "admin"].includes(user.role)) redirect("/admin");
  const [biz] = await db.select().from(businesses).where(eq(businesses.id, user.businessId!));
  const canSubmit = ["draft", "info_requested", "rejected", "rekyc_due"].includes(biz.kybStatus);
  const stage = stageOf(biz.kybStatus);
  const buyer = user.role === "buyer";
  const { ids } = market();
  const oneId = ids.kyb.label === ids.taxReg.label; // in Zambia a single number does both jobs
  const optional = <span className="font-normal text-faint">(if applicable)</span>;

  return (
    <>
      <PageHead title="Business verification" eyebrow="Verification" sub={biz.legalName} />

      <div className="mb-10"><Steps labels={STAGES} current={stage === 2 ? 3 : stage} label="Verification progress" /></div>

      {biz.kybNote && (
        <LedgerRow label="From our team" sub="About your last submission">
          <Notice tone="warn"><span><b>Note from our team:</b> {biz.kybNote}</span></Notice>
        </LedgerRow>
      )}
      {biz.kybStatus === "approved" && (
        <LedgerRow label="You're verified">
          <p className="t-label mb-3"><StatusDot tone="done">Verified</StatusDot></p>
          <p className="max-w-[62ch] text-muted">{user.role === "seller" ? "Next, add the buyers who owe you money, then upload an invoice." : buyer ? "Invoices from your suppliers will wait for your confirmation." : "You can now use the platform."}</p>
          <div className="mt-5 flex flex-wrap gap-3">{user.role === "seller" ? <><Link className="btn btn-primary btn-sm" href="/seller/buyers">Add your buyers</Link><Link className="btn btn-ghost btn-sm" href="/seller/invoices">Invoices</Link></> : buyer ? <Link className="btn btn-primary btn-sm" href="/buyer/invoices">Invoices awaiting confirmation</Link> : null}</div>
        </LedgerRow>
      )}
      {(biz.kybStatus === "under_review" || biz.kybStatus === "submitted") && (
        <LedgerRow label="Under review">
          <p className="t-label mb-3"><StatusDot tone="wait">In review</StatusDot></p>
          <p className="max-w-[62ch] text-muted">Our team is checking your details. You&apos;ll get a notification as soon as there is a decision. You don&apos;t need to do anything.</p>
        </LedgerRow>
      )}

      {canSubmit && buyer && (
        <LedgerRow label="Your company" sub="Two details and your consent">
          <form action={submitLight} className="grid max-w-3xl gap-6">
            {!oneId && <Field label={ids.taxReg.label} hint={ids.taxReg.hint}><input name="gstin" required className="field" /></Field>}
            <Field label={oneId ? ids.kyb.label : `Business ${ids.kyb.label}`} hint={ids.kyb.hint}><input name="pan" required className="field" /></Field>
            <label className="flex items-start gap-3 text-[14px] text-muted"><input name="consent" type="checkbox" required className="mt-0.5" />{CONSENT_TEXT}</label>
            <button className="btn btn-primary justify-self-start">Verify</button>
          </form>
          <details className="mt-10 max-w-3xl border-t border-hair pt-5">
            <summary className="m-link w-fit cursor-pointer">Is your company based outside {market().name}?</summary>
            <form action={submitForeign} className="mt-6 grid gap-6">
              <Field label="Country (two-letter code, for example US, GB, AE)"><input name="country" required maxLength={2} className="field uppercase" /></Field>
              <Field label="Tax or company registration number"><input name="taxId" required className="field" /></Field>
              <label className="flex items-start gap-3 text-[14px] text-muted"><input name="consent" type="checkbox" required className="mt-0.5" />{CONSENT_TEXT}</label>
              <button className="btn btn-ghost justify-self-start">Verify as an overseas company</button>
            </form>
          </details>
        </LedgerRow>
      )}
      {canSubmit && !buyer && (
        <form action={submit} data-ledger>
          <LedgerRow label="Business identity" sub="Registration numbers">
            <div className="grid max-w-3xl gap-x-10 gap-y-6 sm:grid-cols-2">
              <Field label={oneId ? ids.kyb.label : `Business ${ids.kyb.label}`} hint={ids.kyb.hint}><input name="pan" required className="field" /></Field>
              {!oneId && <Field label={ids.taxReg.label} hint={ids.taxReg.hint}><input name="gstin" required className="field" /></Field>}
              {ids.msme && <Field className="sm:col-span-2" label={<>{ids.msme.label} {optional}</>} hint={ids.msme.hint}><input name="udyam" className="field" /></Field>}
              {ids.companyReg && <Field className="sm:col-span-2" label={<>{ids.companyReg.label} {optional}</>} hint={ids.companyReg.hint}><input name="cin" className="field" /></Field>}
            </div>
          </LedgerRow>
          <LedgerRow label="Director or beneficial owner">
            <div className="grid max-w-3xl gap-x-10 gap-y-6 sm:grid-cols-2">
              <Field label="Full name"><input name="uboName" required className="field" /></Field>
              <Field label={<>{ids.director} <span className="font-normal text-faint">(optional)</span></>}><input name="uboDin" className="field" /></Field>
            </div>
          </LedgerRow>
          <LedgerRow label="Settlement bank account" sub="Where advances are paid">
            <div className="grid max-w-3xl gap-x-10 gap-y-6 sm:grid-cols-2">
              <Field label={ids.bankAccount.label} hint={ids.bankAccount.hint}><input name="accountNumber" required className="field" /></Field>
              <Field label={ids.bankCode.label} hint={ids.bankCode.hint}><input name="ifsc" required className="field" /></Field>
              <Field className="sm:col-span-2" label="Account holder name"><input name="holderName" required className="field" /></Field>
            </div>
            <p className="mt-6 max-w-3xl text-[13px] text-muted">Advances are paid to this account. The holder name must match your business name.</p>
          </LedgerRow>
          <LedgerRow label="Consent" sub="Then submit">
            <div className="grid max-w-3xl gap-6">
              <label className="flex items-start gap-3 text-[14px] text-muted"><input name="consent" type="checkbox" required className="mt-0.5" />{CONSENT_TEXT}</label>
              <button className="btn btn-primary justify-self-start">Submit for verification</button>
            </div>
          </LedgerRow>
        </form>
      )}
      {!buyer && <Documents businessId={biz.id} error={q.docError} />}
    </>
  );
}
