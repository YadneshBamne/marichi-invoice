"use client";
import { useCallback, useEffect, useState } from "react";
import { authClient } from "@/lib/auth-client";
import { Pill } from "@/components/ui/cards";
import { Alert } from "@/components/ui/forms";
import { Field, Panel, StatusDot } from "@/components/ui/page";

type Sess = { id: string; token: string; userAgent?: string | null; ipAddress?: string | null; createdAt: Date | string };

const device = (ua?: string | null) => {
  if (!ua) return "Unknown device";
  const b = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  const o = /Windows/.test(ua) ? "Windows" : /Mac OS/.test(ua) ? "macOS" : /Android/.test(ua) ? "Android" : /iPhone|iPad/.test(ua) ? "iOS" : /Linux/.test(ua) ? "Linux" : "";
  return o ? `${b} on ${o}` : b;
};

export function SecurityPanels() {
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [codes, setCodes] = useState<string[] | null>(null);
  const [sessions, setSessions] = useState<Sess[]>([]);
  const [current, setCurrent] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [l, c] = await Promise.all([authClient.listSessions(), authClient.getSession()]);
    setSessions((l.data ?? []) as Sess[]);
    setCurrent(c.data?.session.token ?? null);
  }, []);
  useEffect(() => { load(); }, [load]);

  async function changePassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg(null);
    const f = new FormData(e.currentTarget);
    if (f.get("next") !== f.get("confirm")) return setMsg({ ok: false, text: "The new passwords don't match." });
    const { error } = await authClient.changePassword({ currentPassword: String(f.get("current")), newPassword: String(f.get("next")), revokeOtherSessions: true });
    if (error) return setMsg({ ok: false, text: error.message ?? "Could not change the password." });
    (e.target as HTMLFormElement).reset();
    setMsg({ ok: true, text: "Password changed. Other devices have been signed out." }); load();
  }
  async function regenerate(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setMsg(null);
    const f = new FormData(e.currentTarget);
    const { data, error } = await authClient.twoFactor.generateBackupCodes({ password: String(f.get("password")) });
    if (error || !data) return setMsg({ ok: false, text: error?.message ?? "Could not generate backup codes." });
    setCodes(data.backupCodes); (e.target as HTMLFormElement).reset();
  }
  const revoke = async (token: string) => { await authClient.revokeSession({ token }); load(); };

  return (
    <>
      {msg && <div className="mb-4"><Alert tone={msg.ok ? "good" : "bad"}>{msg.text}</Alert></div>}

      <Panel title="Change password">
        <form onSubmit={changePassword} className="grid max-w-xl gap-6">
          <Field label="Current password"><input name="current" type="password" required autoComplete="current-password" className="field font-normal" /></Field>
          <Field label="New password" hint="At least 10 characters. Changing it signs you out everywhere else."><input name="next" type="password" required minLength={10} autoComplete="new-password" className="field font-normal" /></Field>
          <Field label="Confirm new password"><input name="confirm" type="password" required minLength={10} autoComplete="new-password" className="field font-normal" /></Field>
          <div><button className="btn btn-primary">Update password</button></div>
        </form>
      </Panel>

      <Panel title="Two-factor authentication" action={<StatusDot tone="done">Enabled</StatusDot>}>
        <p className="max-w-xl text-muted">Required on every account. Each sign-in asks for a code from your authenticator app.</p>
        <form onSubmit={regenerate} className="mt-8 grid max-w-xl gap-4">
          <p className="t-label">Backup codes</p>
          <p className="text-[13px] text-muted">Use a backup code if you lose your phone. Generating new codes cancels the old ones.</p>
          <div className="flex flex-wrap items-end gap-4"><Field label="Your password" className="min-w-56 flex-1"><input name="password" type="password" required placeholder="Confirm your password" autoComplete="current-password" className="field font-normal" /></Field><button className="btn btn-ghost btn-sm">Generate</button></div>
        </form>
        {codes && (
          <div className="anim-pop m-surface mt-6 max-w-xl p-5">
            <p className="t-label">Save these now. They are shown once.</p>
            <pre className="mt-3 font-mono text-sm leading-6">{codes.join("\n")}</pre>
          </div>
        )}
      </Panel>

      <Panel title="Active sessions" action={sessions.length > 1 ? <button className="btn btn-ghost btn-sm" onClick={async () => { await authClient.revokeOtherSessions(); load(); }}>Sign out other devices</button> : null}>
        <ul className="rows">
          {sessions.length === 0 && <li className="py-4 text-muted">Loading…</li>}
          {sessions.map((s) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <span><b>{device(s.userAgent)}</b>{s.token === current && <span className="ml-3"><Pill>This device</Pill></span>}<span className="block text-[13px] text-muted">{s.ipAddress ?? "Unknown IP"} · signed in {new Date(s.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span></span>
              {s.token !== current && <button className="btn btn-ghost btn-sm" onClick={() => revoke(s.token)}>Sign out</button>}
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}
