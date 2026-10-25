import Link from "next/link";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/server/db/client";
import { businesses } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { setCompanyLogo, updateCompany } from "@/server/company/service";
import { can } from "@/server/permissions";
import { Empty } from "@/components/ui/cards";
import { Field, KV, Notice, Panel, StatusDot } from "@/components/ui/page";
import { CompanyMark, kybStatus } from "@/components/shell/sidebar";
import { formatMoney } from "@/lib/money";
import { ROLE_META } from "@/components/shell/nav";
import { market } from "@/lib/countries";

export const metadata = { title: "Company" };
const mask = (v: string | null) => (v ? `${v.slice(0, 2)}${"•".repeat(Math.max(v.length - 4, 0))}${v.slice(-2)}` : "Not provided");
const INDUSTRIES = ["Manufacturing", "Textiles and apparel", "Food and agriculture", "Pharma and healthcare", "Electronics", "Logistics", "Construction", "Retail and distribution", "IT and services", "Other"];

async function save(fd: FormData) {
  "use server";
  const u = await requireUser(["seller", "buyer", "financier"]);
  const actor = { id: u.id, role: u.role, orgRole: u.orgRole, businessId: u.businessId };
  await updateCompany(db, actor, { displayName: String(fd.get("name") ?? ""), phone: String(fd.get("phone") ?? ""), city: String(fd.get("city") ?? ""), industry: String(fd.get("industry") ?? "") });
  const logo = fd.get("logo");
  if (logo instanceof File && logo.size > 0) await setCompanyLogo(db, actor, Buffer.from(await logo.arrayBuffer()), logo.type);
  revalidatePath("/", "layout"); // the sidebar shows the name and picture
}

export default async function Organization() {
  const u = await requireUser();
  if (!u.businessId) return <Empty>Staff accounts ({ROLE_META[u.role]?.label}) aren&apos;t linked to a company.</Empty>;
  const [b] = await db.select().from(businesses).where(eq(businesses.id, u.businessId));
  const edit = can(u, "company.edit");
  const name = b.displayName ?? b.legalName;
  const rows: [string, React.ReactNode][] = [
    ["Legal name", b.legalName], ["Entity type", b.entityType.replaceAll("_", " ")], [market().ids.taxReg.label, b.gstin ?? "Not provided"], [market().ids.kyb.label, mask(b.pan)], ...(market().ids.companyReg ? [[market().ids.companyReg!.label, b.cin ?? "Not provided"] as [string, string]] : []),
    ["Verification", <StatusDot key="k" tone={kybStatus(b.kybStatus).dot}>{b.kybStatus.replaceAll("_", " ")}</StatusDot>],
    ...(u.role === "seller" ? [["Credit limit", b.creditLimit > 0n ? formatMoney(b.creditLimit) : "Default policy limit"] as [string, React.ReactNode]] : []),
  ];
  return (
    <>
      <Panel title="Company profile" tour="company-profile">
        <form action={save} className="grid gap-8 sm:grid-cols-[auto_1fr]">
          <div className="flex flex-col items-start gap-3">
            <CompanyMark name={name} logoUrl={u.biz?.logoRef ? `/api/company/logo?v=${u.biz.logoRef.slice(0, 12)}` : null} className="h-28 w-28 text-2xl" />
            {edit && <label className="btn btn-ghost btn-sm cursor-pointer">Change picture<input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" /></label>}
            <p className="text-[13px] text-faint">PNG, JPEG or WebP, under 1 MB</p>
          </div>
          <div className="grid max-w-3xl gap-x-8 gap-y-6 sm:grid-cols-2">
            <Field label="Company name" className="sm:col-span-2"><input name="name" defaultValue={name} readOnly={!edit} required minLength={2} maxLength={60} className="field font-normal" /></Field>
            <Field label="Phone"><input name="phone" defaultValue={b.phone ?? ""} readOnly={!edit} className="field font-normal" /></Field>
            <Field label="City"><input name="city" defaultValue={b.city ?? ""} readOnly={!edit} className="field font-normal" /></Field>
            <Field label="Industry" className="sm:col-span-2">
              <select name="industry" defaultValue={b.industry ?? ""} disabled={!edit} className="field font-normal"><option value="">Not set</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></Field>
            {edit ? <div className="sm:col-span-2"><button className="btn btn-primary">Save changes</button></div> : <p className="text-[13px] text-muted sm:col-span-2">Only the company owner can edit these details.</p>}
          </div>
        </form>
      </Panel>

      <Panel title="Legal and verification" action={<Link href="/onboarding" className="m-link text-[14px]">Verification</Link>}>
        <KV cols={2} rows={rows.map(([k, v]) => [k, typeof v === "string" ? <span key={k} className="first-letter:uppercase">{v}</span> : v])} />
        {b.kybNote && <div className="mt-6"><Notice tone="info"><span>{b.kybNote}</span></Notice></div>}
        <p className="mt-6 text-[13px] text-muted">To correct legal details, raise a support request. Changes are re-verified.</p>
      </Panel>
    </>
  );
}
