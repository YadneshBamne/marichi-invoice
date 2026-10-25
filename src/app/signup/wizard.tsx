"use client";
import Link from "next/link";
import { startTransition, useActionState, useRef, useState } from "react";
import { Choice, Steps } from "@/components/flow/steps";
import { Icon } from "@/components/ui/icons";
import { Alert, PasswordInput, SubmitButton } from "@/components/ui/forms";
import { Field, Notice, StatusDot } from "@/components/ui/page";
import { signUp, type SignUpState } from "./actions";

const TYPES = [
  { id: "seller", icon: "invoice", title: "Seller", d: "I supply goods or services and want to be paid sooner on my invoices." },
  { id: "buyer", icon: "building", title: "Buyer", d: "I buy from suppliers who finance their invoices with MarichiInvoice." },
  { id: "financier", icon: "bank", title: "Financier", d: "I am a licensed institution and want to deploy capital against confirmed invoices." },
] as const;
const ENTITIES = [["pvt_ltd", "Private limited company"], ["public_ltd", "Public limited company"], ["llp", "Limited liability partnership"], ["partnership", "Partnership firm"], ["proprietorship", "Sole proprietorship"], ["other", "Other"]];
const STEPS = ["Account type", "Your details", "Security"];

const rules = (p: string) => [
  { ok: p.length >= 10, t: "At least 10 characters" },
  { ok: /[a-z]/.test(p) && /[A-Z]/.test(p), t: "Upper and lower case letters" },
  { ok: /\d/.test(p), t: "A number" },
  { ok: /[^A-Za-z0-9]/.test(p), t: "A symbol" },
];

export function SignupWizard({ initialRole }: { initialRole?: "seller" | "buyer" | "financier" }) {
  const [state, action, pending] = useActionState<SignUpState, FormData>(signUp, {});
  const [step, setStep] = useState(initialRole ? 1 : 0); // coming from a front door, the role is already chosen
  const [role, setRole] = useState<string>(initialRole ?? "seller");
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [local, setLocal] = useState("");
  const box = useRef<HTMLFormElement>(null);
  const r = rules(pw);
  const score = r.filter((x) => x.ok).length;

  // Every step stays mounted (so the whole form submits at once); Next validates only the visible step.
  const next = () => {
    const inputs = box.current?.querySelectorAll<HTMLInputElement | HTMLSelectElement>(`[data-step="${step}"] input, [data-step="${step}"] select`) ?? [];
    for (const i of inputs) if (!i.reportValidity()) return;
    setLocal(""); setStep((s) => s + 1);
  };
  // Submitted by hand (not via the form's action) because React resets uncontrolled fields after an action, which would wipe the form on an error.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (pw !== confirm) return setLocal("The two passwords don't match.");
    if (score < 3) return setLocal("Choose a stronger password: meet at least three of the checks below.");
    setLocal("");
    const fd = new FormData(e.currentTarget);
    startTransition(() => action(fd));
  };

  return (
    <form onSubmit={submit} ref={box}>
      <div className="mb-9"><Steps labels={STEPS} current={step} /></div>

      <input type="hidden" name="role" value={role} />

      <div data-step="0" hidden={step !== 0} className="grid gap-5">
        <p className="t-label">What best describes you?</p>
        <ul className="border-t border-ink">
          {TYPES.map((t) => (
            <li key={t.id} className="border-b border-hair">
              <Choice on={role === t.id} onClick={() => setRole(t.id)} icon={t.icon} title={t.title}>{t.d}</Choice>
            </li>
          ))}
        </ul>
        <button type="button" onClick={next} className="btn btn-primary w-full">Continue<Icon name="arrow-right" className="h-4 w-4" /></button>
      </div>

      <div data-step="1" hidden={step !== 1} className="grid gap-6">
        {initialRole && <Notice>Creating a <b>{TYPES.find((t) => t.id === role)?.title.toLowerCase()}</b> account. <button type="button" onClick={() => setStep(0)} className="m-link">Change</button></Notice>}
        <Field label="Your full name"><input name="name" required autoComplete="name" className="field" /></Field>
        <Field label="Work email"><input name="email" type="email" required autoComplete="username" className="field" placeholder="you@company.com" /></Field>
        <Field label="Business legal name"><input name="legalName" required className="field" placeholder={role === "financier" ? "The institution's registered name" : "As registered, e.g. Asha Traders Private Limited"} /></Field>
        <Field label="Entity type">
          <select name="entityType" required defaultValue="" className="field"><option value="" disabled>Select</option>{ENTITIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </Field>
        <div className="flex gap-3 pt-1"><button type="button" onClick={() => setStep(0)} className="btn btn-ghost">Back</button><button type="button" onClick={next} className="btn btn-primary flex-1">Continue<Icon name="arrow-right" className="h-4 w-4" /></button></div>
      </div>

      <div data-step="2" hidden={step !== 2} className="grid gap-6">
        <PasswordInput label="Create a password" name="password" required minLength={10} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} />
        <div>
          <div className="flex gap-1.5" aria-hidden>{[0, 1, 2, 3].map((n) => <span key={n} className={`h-[3px] flex-1 transition-colors duration-300 ${n < score ? (score <= 2 ? "bg-r-600" : "bg-ink") : "bg-hair"}`} />)}</div>
          <ul className="mt-3 grid gap-x-6 gap-y-1.5 text-[13.5px] sm:grid-cols-2">{r.map((x) => <li key={x.t} className={x.ok ? "" : "text-muted"}><StatusDot tone={x.ok ? "done" : "wait"}>{x.t}</StatusDot></li>)}</ul>
        </div>
        <PasswordInput label="Confirm password" name="confirm" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
        <label className="flex items-start gap-3 text-[14px] text-muted"><input name="terms" type="checkbox" required className="mt-0.5" />
          <span>I agree to the <Link href="/terms" target="_blank" className="m-link">Terms of use</Link> and have read the <Link href="/privacy" target="_blank" className="m-link">Privacy notice</Link>.</span>
        </label>
        {(local || state.error) && <Alert>{local || state.error}</Alert>}
        <div className="flex gap-3 pt-1"><button type="button" onClick={() => setStep(1)} className="btn btn-ghost">Back</button><SubmitButton pending={pending} className="flex-1">{pending ? "Creating account" : "Create account"}</SubmitButton></div>
        <p className="text-[13px] text-muted">Next you will set up two-factor authentication, which is required on every account.</p>
      </div>
    </form>
  );
}
