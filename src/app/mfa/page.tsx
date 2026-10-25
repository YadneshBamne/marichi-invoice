"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { QRCodeSVG } from "qrcode.react";
import { authClient } from "@/lib/auth-client";
import { AuthLayout } from "@/components/ui/public";
import { Steps } from "@/components/flow/steps";
import { Alert, PasswordInput, SubmitButton } from "@/components/ui/forms";
import { Field } from "@/components/ui/page";

const STEPS = ["Confirm password", "Scan and verify", "Save backup codes"];

export default function MfaSetup() {
  const router = useRouter();
  const [uri, setUri] = useState("");
  const [codes, setCodes] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(false);
  const step = done ? 2 : uri ? 1 : 0;

  async function start(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setPending(true);
    const { data, error } = await authClient.twoFactor.enable({ password: String(new FormData(e.currentTarget).get("password")) });
    setPending(false);
    if (error || !data || data.method !== "totp") return setErr(error?.message ?? "Could not start setup. Check your password.");
    setUri(data.totpURI); setCodes(data.backupCodes);
  }
  async function verify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setPending(true);
    const { error } = await authClient.twoFactor.verifyTotp({ code: String(new FormData(e.currentTarget).get("code")).replace(/\s/g, "") });
    setPending(false);
    if (error) return setErr(error.message ?? "That code is not valid. Check the time on your phone and try again.");
    setDone(true);
  }

  return (
    <AuthLayout wide title="Secure your account" sub="Two-factor authentication is required for every MarichiInvoice account.">
      <div className="mb-9"><Steps labels={STEPS} current={step} /></div>

      {step === 0 && (
        <form onSubmit={start} className="grid gap-6">
          <p className="text-[15px] text-muted">You&apos;ll need an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password.</p>
          <PasswordInput label="Confirm your password" name="password" required autoComplete="current-password" autoFocus />
          {err && <Alert>{err}</Alert>}
          <SubmitButton pending={pending}>Continue</SubmitButton>
        </form>
      )}

      {step === 1 && (
        <form onSubmit={verify} className="grid gap-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            <div className="w-fit shrink-0 bg-white p-3 outline outline-1 outline-ink"><QRCodeSVG value={uri} size={160} /></div>
            <ol className="grid list-decimal gap-2 pl-5 text-[15px] text-muted">
              <li>Open your authenticator app and add an account.</li>
              <li>Scan this code with the camera.</li>
              <li>Enter the 6-digit code the app shows.</li>
            </ol>
          </div>
          <Field label="6-digit code"><input name="code" required autoFocus inputMode="numeric" autoComplete="one-time-code" maxLength={7} className="field num text-[26px] tracking-[.28em]" placeholder="000000" /></Field>
          {err && <Alert>{err}</Alert>}
          <SubmitButton pending={pending}>Verify code</SubmitButton>
        </form>
      )}

      {step === 2 && (
        <div className="grid gap-6">
          <Alert tone="good">Two-factor authentication is on.</Alert>
          <div>
            <p className="t-label">Your backup codes</p>
            <p className="mt-1 text-[15px] text-muted">Each code works once if you lose your phone. They are shown only now. Store them somewhere safe.</p>
            <ul className="num mt-4 grid grid-cols-2 gap-x-8 border-t border-ink text-[15px]">{codes.map((c) => <li key={c} className="border-b border-hair py-2.5">{c}</li>)}</ul>
            <button type="button" className="m-link mt-4" onClick={() => navigator.clipboard?.writeText(codes.join("\n"))}>Copy codes</button>
          </div>
          <label className="flex items-start gap-3 text-[15px]"><input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} className="mt-0.5" />I have saved my backup codes.</label>
          <button disabled={!saved} onClick={() => router.push("/dashboard")} className="btn btn-primary w-full">Continue to MarichiInvoice</button>
        </div>
      )}
    </AuthLayout>
  );
}
