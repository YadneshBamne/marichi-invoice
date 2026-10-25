"use client";
import { useRef, useState, useTransition } from "react";
import { Choice, Steps } from "@/components/flow/steps";
import { Bar } from "@/components/shell/overlay";
import { Icon, Logo } from "@/components/ui/icons";
import { Alert, Spinner } from "@/components/ui/forms";
import { Ledger, LedgerRow } from "@/components/ui/ledger";
import { Field, PageHead } from "@/components/ui/page";
import { INVITABLE, ORG_ROLE_BLURB, ORG_ROLE_LABEL, type OrgRole } from "@/server/permissions";
import { finishSetup, inviteTeamMember, saveApps, saveProfile } from "./actions";

type App = { id: string; name: string; icon: string; blurb: string; core: boolean; on: boolean };
type Soon = { slug: string; title: string; icon: string; phase: number; summary: string };
type Added = { email: string; orgRole: OrgRole; emailed: boolean };

const STEPS = ["Apps", "Company", "Team", "Finish"];
const INDUSTRIES = ["Manufacturing", "Textiles and apparel", "Food and agriculture", "Pharma and healthcare", "Electronics", "Logistics", "Construction", "Retail and distribution", "IT and services", "Other"];

export function SetupWizard({ type, firstName, legalName, hasLogo, catalog, soon, picked }: { type: string; firstName: string; legalName: string; hasLogo: boolean; catalog: App[]; soon: Soon[]; picked: string[] }) {
  const [step, setStep] = useState(0);
  const [sel, setSel] = useState(new Set(picked));
  const [name, setName] = useState(legalName);
  const [preview, setPreview] = useState<string | null>(null);
  const [team, setTeam] = useState<Added[]>([]);
  const [err, setErr] = useState("");
  const [pending, start] = useTransition();
  const appCount = catalog.filter((c) => c.core || sel.has(c.id)).length;
  const profile = useRef<HTMLFormElement>(null);
  const member = useRef<HTMLFormElement>(null);

  const toggle = (id: string) => setSel((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const go = (n: number) => { setErr(""); setStep(n); window.scrollTo({ top: 0 }); };
  const run = (fn: () => Promise<{ ok: boolean; error?: string } | void>, next?: number) => start(async () => {
    setErr("");
    const r = await fn();
    if (r && !r.ok) return setErr(r.error ?? "Something went wrong.");
    if (next !== undefined) go(next);
  });

  const nextFromApps = () => run(() => saveApps([...sel]), 1);
  const nextFromProfile = () => {
    const f = profile.current!;
    if (!f.reportValidity()) return;
    run(() => saveProfile(new FormData(f)), 2);
  };
  const inviteOne = () => {
    const f = member.current!;
    if (!f.reportValidity()) return;
    const fd = new FormData(f);
    const p = { email: String(fd.get("email")), orgRole: String(fd.get("orgRole")) as OrgRole };
    start(async () => {
      setErr("");
      const r = await inviteTeamMember(p);
      if (!r.ok) return setErr(r.error);
      setTeam((t) => [...t, { email: r.email, orgRole: p.orgRole, emailed: r.emailed }]);
      f.reset();
    });
  };

  return (
    <div className="min-h-dvh">
      <Bar>
        <span className="tb__logo"><Logo className="h-full w-full" /></span>
        <div className="tb__trail"><span className="t-label">MarichiInvoice · Company setup</span></div>
      </Bar>

      <Ledger>
        <main id="main" className="ledger-in">
          <div key={step} className="page-in">
            {step === 0 && (
              <>
                <PageHead title="What will your company use?" eyebrow={`Welcome, ${firstName}`} sub="Switch on the apps you need. You can add or remove them later from the Apps page." />
                <div className="mb-10"><Steps labels={STEPS} current={step} label="Setup progress" /></div>
                <LedgerRow label="Apps" sub={`${appCount} switched on`}>
                  <ul className="grid gap-x-10 border-t border-ink lg:grid-cols-2">
                    {catalog.map((a) => (
                      <li key={a.id} className="border-b border-hair">
                        <Choice on={a.core || sel.has(a.id)} disabled={a.core} onClick={() => toggle(a.id)} icon={a.icon} title={a.name} tag={a.core && <span className="pill">Included</span>}>{a.blurb}</Choice>
                      </li>
                    ))}
                  </ul>
                </LedgerRow>
                <LedgerRow label="Coming soon" sub="Follow the ones you want to hear about. They show in your menu as planned.">
                  <ul className="grid gap-x-10 border-t border-ink lg:grid-cols-2">
                    {soon.map((s) => (
                      <li key={s.slug} className="border-b border-hair">
                        <Choice on={sel.has(s.slug)} onClick={() => toggle(s.slug)} icon={s.icon} title={s.title} tag={<span className="pill pill--neutral">Phase {s.phase}</span>}>{s.summary}</Choice>
                      </li>
                    ))}
                  </ul>
                </LedgerRow>
              </>
            )}

            {step === 1 && (
              <>
                <PageHead title="Set up your company" eyebrow="Company" sub="This is how your workspace will appear to you and your team." />
                <div className="mb-10"><Steps labels={STEPS} current={step} label="Setup progress" /></div>
                <LedgerRow label="Company" sub="Name, logo and contact">
                  <form ref={profile} onSubmit={(e) => e.preventDefault()} className="grid max-w-3xl gap-x-10 gap-y-8 sm:grid-cols-[auto_1fr]">
                    <div className="grid content-start justify-items-start gap-3">
                      <label className="group relative grid h-32 w-32 cursor-pointer place-items-center overflow-hidden border border-dashed border-ink transition-colors hover:bg-panel focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-p-600">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {preview ? <img src={preview} alt="Company logo preview" className="h-full w-full object-cover" /> : (
                          <span className="px-2 text-center text-[13px] font-semibold"><Icon name="upload" className="mx-auto mb-1.5 h-6 w-6" />{hasLogo ? "Replace logo" : "Upload logo"}</span>
                        )}
                        <input name="logo" type="file" accept="image/png,image/jpeg,image/webp" className="sr-only"
                          onChange={(e) => { const f = e.target.files?.[0]; if (!f) return; if (f.size > 1024 * 1024) { setErr("The picture must be under 1 MB."); e.target.value = ""; return; } setErr(""); setPreview(URL.createObjectURL(f)); }} />
                      </label>
                      <p className="text-[13px] text-muted">PNG, JPEG or WebP<br />under 1 MB. Optional.</p>
                    </div>
                    <div className="grid gap-6 sm:grid-cols-2">
                      <Field className="sm:col-span-2" label="Company name" hint="Shown in the menu and headings across your workspace."><input name="name" required minLength={2} maxLength={60} value={name} onChange={(e) => setName(e.target.value)} className="field" /></Field>
                      <Field label="Phone"><input name="phone" type="tel" autoComplete="tel" className="field" placeholder="+91 98765 43210" /></Field>
                      <Field label="City"><input name="city" className="field" /></Field>
                      <Field className="sm:col-span-2" label="Industry"><select name="industry" defaultValue="" className="field"><option value="">Select (optional)</option>{INDUSTRIES.map((i) => <option key={i}>{i}</option>)}</select></Field>
                    </div>
                  </form>
                </LedgerRow>
              </>
            )}

            {step === 2 && (
              <>
                <PageHead title="Invite your team" eyebrow="Team" sub="Each person gets an emailed link, chooses their own password and sets up two-step verification. Nobody else ever knows it. You can do this later from Settings, Team. Only you can invite approvers and admins, because they carry money and access power." />
                <div className="mb-10"><Steps labels={STEPS} current={step} label="Setup progress" /></div>
                <LedgerRow label="Invite" sub="One person at a time">
                  <form ref={member} onSubmit={(e) => { e.preventDefault(); inviteOne(); }} className="grid max-w-3xl gap-7">
                    <Field label="Work email"><input name="email" type="email" required className="field" placeholder="name@company.com" /></Field>
                    <fieldset>
                      <legend className="t-label mb-3">Role</legend>
                      <div className="grid gap-x-8 border-t border-ink sm:grid-cols-2">
                        {INVITABLE.map((r) => (
                          <label key={r} className="flex cursor-pointer items-start gap-3 border-b border-hair px-3 py-3.5 transition-colors hover:bg-panel has-[:checked]:bg-panel">
                            <input type="radio" name="orgRole" value={r} defaultChecked={r === "maker"} className="mt-1" />
                            <span><b>{ORG_ROLE_LABEL[r]}</b><span className="mt-0.5 block text-[13.5px] text-muted">{ORG_ROLE_BLURB[r]}</span></span>
                          </label>
                        ))}
                      </div>
                    </fieldset>
                    <button disabled={pending} className="btn btn-ghost justify-self-start">{pending ? <Spinner /> : <Icon name="mail" className="h-4 w-4" />}Send invitation</button>
                  </form>
                </LedgerRow>
                <LedgerRow label={`Invited (${team.length})`}>
                  {team.length === 0 ? <p className="text-muted">Nobody yet. You can skip this and invite people later.</p> : (
                    <ul className="rows max-w-3xl">
                      {team.map((t) => (
                        <li key={t.email} className="anim-pop py-4">
                          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">{t.email} <span className="pill">{ORG_ROLE_LABEL[t.orgRole]}</span></p>
                          <p className="mt-1 text-[14.5px] text-muted">{t.emailed ? "Invitation emailed. The link works once for 10 days." : "Saved, but the email could not be sent. Use Resend under Settings, Team."}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </LedgerRow>
              </>
            )}

            {step === 3 && (
              <>
                <PageHead title={`${name} is ready`} eyebrow="Finish" sub={`Your workspace has ${appCount} app${appCount === 1 ? "" : "s"}${team.length ? ` and ${team.length} invitation${team.length === 1 ? "" : "s"} sent` : ""}.`} />
                <div className="mb-10"><Steps labels={STEPS} current={step} label="Setup progress" /></div>
                <LedgerRow label="Next" sub="Two things to know">
                  <ul className="rows max-w-3xl">
                    <li className="flex items-start gap-4 py-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink"><Icon name="shield" className="h-5 w-5" /></span><span className="pt-2">{type === "buyer" ? "Verify your company so suppliers can be paid against your confirmations." : "Verify your business (KYB) to start getting offers."}</span></li>
                    <li className="flex items-start gap-4 py-4"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink"><Icon name="play" className="h-5 w-5" /></span><span className="pt-2">A short tour will show you around the first time.</span></li>
                  </ul>
                </LedgerRow>
              </>
            )}

            <LedgerRow>
              {err && <div className="mb-6 max-w-3xl"><Alert>{err}</Alert></div>}
              <div className="flex flex-wrap items-center justify-between gap-3">
                {step > 0 && step < 3 ? <button onClick={() => go(step - 1)} disabled={pending} className="btn btn-ghost">Back</button> : <span />}
                <div className="flex flex-wrap gap-3">
                  {step === 2 && <button onClick={() => go(3)} disabled={pending} className="btn btn-ghost">Skip for now</button>}
                  {step === 0 && <button onClick={nextFromApps} disabled={pending} className="btn btn-primary">{pending && <Spinner />}Continue</button>}
                  {step === 1 && <button onClick={nextFromProfile} disabled={pending} className="btn btn-primary">{pending && <Spinner />}Continue</button>}
                  {step === 2 && <button onClick={() => go(3)} disabled={pending} className="btn btn-primary">{team.length ? "Continue" : "Continue without team"}</button>}
                  {step === 3 && <button onClick={() => run(() => finishSetup())} disabled={pending} className="btn btn-primary px-8">{pending && <Spinner />}Go to my workspace</button>}
                </div>
              </div>
            </LedgerRow>
          </div>
        </main>
      </Ledger>
    </div>
  );
}
