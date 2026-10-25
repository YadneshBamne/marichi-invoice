"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { AuthLayout } from "@/components/ui/public";
import { Alert, PasswordInput, SubmitButton } from "@/components/ui/forms";
import { Field } from "@/components/ui/page";

/** Where to go after signing in: a same-site path the page asked for (such as an invitation), otherwise the dashboard. */
const landing = () => {
  const n = new URLSearchParams(window.location.search).get("next");
  return n && n.startsWith("/") && !n.startsWith("//") ? n : "/dashboard";
};

export default function Login() {
  const router = useRouter();
  const [step, setStep] = useState<"password" | "totp">("password");
  const [backup, setBackup] = useState(false);
  const [err, setErr] = useState("");
  const [pending, setPending] = useState(false);

  async function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setPending(true);
    const fd = new FormData(e.currentTarget);
    const { data, error } = await authClient.signIn.email({ email: String(fd.get("email")), password: String(fd.get("password")) });
    setPending(false);
    if (error) return setErr(error.message ?? "Sign-in failed. Check your details and try again.");
    if (data && "twoFactorRedirect" in data && data.twoFactorRedirect) return setStep("totp");
    router.push(landing()); // the guard sends people on to whatever they still owe: two-factor, company setup
  }
  async function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setPending(true);
    const code = String(new FormData(e.currentTarget).get("code")).replace(/\s/g, "");
    const { error } = backup ? await authClient.twoFactor.verifyBackupCode({ code }) : await authClient.twoFactor.verifyTotp({ code });
    setPending(false);
    if (error) return setErr(error.message ?? "That code didn't work. Try again.");
    router.push(landing());
  }

  return (
    <AuthLayout
      title={step === "password" ? "Welcome back" : "Two-step verification"}
      sub={step === "password" ? "Log in to your MarichiInvoice workspace." : backup ? "Enter one of your saved backup codes." : "Enter the 6-digit code from your authenticator app."}
      footer={step === "password" ? <>New to MarichiInvoice? <Link className="m-link" href="/signup">Create an account</Link></> : null}
    >
      {step === "password" ? (
        <form onSubmit={onPassword} className="grid gap-6">
          <Field label="Work email"><input name="email" type="email" required autoComplete="username" autoFocus className="field" placeholder="you@company.com" /></Field>
          <PasswordInput label="Password" name="password" required autoComplete="current-password" hint={<Link href="/forgot-password" className="m-link text-[13px]">Forgot password?</Link>} />
          {err && <Alert>{err}</Alert>}
          <SubmitButton pending={pending}>{pending ? "Signing in" : "Log in"}</SubmitButton>
        </form>
      ) : (
        <form onSubmit={onCode} className="grid gap-6">
          <Field label={backup ? "Backup code" : "Authentication code"}>
            <input name="code" required autoFocus autoComplete="one-time-code" inputMode={backup ? "text" : "numeric"} maxLength={backup ? 20 : 7}
              className="field num text-[26px] tracking-[.28em]" placeholder={backup ? "xxxxx-xxxxx" : "000000"} />
          </Field>
          {err && <Alert>{err}</Alert>}
          <SubmitButton pending={pending}>{pending ? "Verifying" : "Verify and continue"}</SubmitButton>
          <div className="flex flex-wrap justify-between gap-x-6 gap-y-2 text-[15px]">
            <button type="button" onClick={() => { setBackup(!backup); setErr(""); }} className="m-link">{backup ? "Use authenticator app" : "Use a backup code"}</button>
            <button type="button" onClick={() => { setStep("password"); setErr(""); setBackup(false); }} className="m-link">Back</button>
          </div>
        </form>
      )}
    </AuthLayout>
  );
}
