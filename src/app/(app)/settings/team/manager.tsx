"use client";
import { useRef, useState, useTransition } from "react";
import { Alert, Spinner } from "@/components/ui/forms";
import { Icon } from "@/components/ui/icons";
import { Pill, type Tone } from "@/components/ui/cards";
import { Field, Panel } from "@/components/ui/page";
import { INVITABLE, ORG_ROLE_BLURB, ORG_ROLE_LABEL, POWERFUL, type OrgRole } from "@/server/permissions";
import { acceptOwner, cancelInvite, cancelOwnerOffer, changeRole, invite, offerOwner, resend, sendResetLink, setDual, suspend } from "./actions";

export type Person = { id: string; name: string; email: string; orgRole: OrgRole; suspended: boolean; twoFactor: boolean; you: boolean };
export type Invite = { id: string; email: string; orgRole: OrgRole; expired: boolean; expiresAt: string };
type Transfer = { toId: string; toName: string; expiresAt: string } | null;

const ROLE_TONE: Record<OrgRole, Tone> = { owner: "good", admin: "good", approver: "good", maker: "neutral", viewer: "neutral" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function TeamManager({ people, invites, me, manage, grant, dual, transfer }: {
  people: Person[]; invites: Invite[]; me: { id: string; orgRole: string }; manage: boolean; grant: boolean; dual: boolean; transfer: Transfer;
}) {
  const [err, setErr] = useState("");
  const [note, setNote] = useState("");
  const [pending, start] = useTransition();
  const [busy, setBusy] = useState<string | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const owner = me.orgRole === "owner";
  // The roles this person may hand out: only the owner gives approver or admin, because those carry money power.
  const grantable = INVITABLE.filter((r) => grant || !POWERFUL.includes(r));

  const run = (id: string, fn: () => Promise<{ ok: boolean; error?: string; emailed?: boolean }>, done?: string) => {
    setErr(""); setNote(""); setBusy(id);
    start(async () => {
      const r = await fn();
      setBusy(null);
      if (!r.ok) { setErr(r.error ?? "Something went wrong."); return; }
      if (r.emailed === false) setNote("The invitation was saved but the email could not be sent. Use Resend to try again.");
      else if (done) setNote(done);
    });
  };
  const canTouch = (p: Person) => manage && p.orgRole !== "owner" && !p.you && (grant || !POWERFUL.includes(p.orgRole));

  return (
    <>
      {err && <div className="mb-4"><Alert>{err}</Alert></div>}
      {note && <div className="mb-4"><Alert tone="good">{note}</Alert></div>}

      {transfer && transfer.toId === me.id && (
        <Panel title="Ownership offered" sub="Waiting for your answer">
          <p className="font-semibold">You have been offered ownership of this company</p>
          <p className="mt-1 max-w-xl text-muted">Accepting makes you the only owner. The current owner becomes an admin. The offer stands until {day(transfer.expiresAt)}.</p>
          <button className="btn btn-primary mt-5" disabled={pending} onClick={() => run("acc", acceptOwner, "You are now the owner.")}>{busy === "acc" && <Spinner />}Accept ownership</button>
        </Panel>
      )}

      <Panel title={`People (${people.length})`}>
        <ul className="rows">
          {people.map((p, n) => (
            <li key={p.id} data-reveal="row" style={{ "--i": n } as React.CSSProperties} className="flex flex-wrap items-center gap-4 py-4">
              <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center bg-ink text-[13px] font-bold text-page">{p.name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}</span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2 font-semibold">{p.name}{p.you && <span className="text-[13px] font-normal text-faint">(you)</span>}
                  <Pill tone={ROLE_TONE[p.orgRole]}>{ORG_ROLE_LABEL[p.orgRole]}</Pill>
                  {p.suspended && <Pill tone="bad">Suspended</Pill>}
                  {!p.twoFactor && !p.suspended && <Pill tone="bad">Two-step not set up</Pill>}
                </span>
                <span className="block truncate text-[13px] text-muted">{p.email}</span>
              </span>
              {canTouch(p) && (
                <span className="flex flex-wrap items-center gap-2">
                  <select aria-label={`Role for ${p.name}`} value={p.orgRole} disabled={pending} className="field-inline !py-1.5 text-sm"
                    onChange={(e) => run(p.id, () => changeRole(p.id, e.target.value), "Role updated.")}>
                    {INVITABLE.filter((r) => grant || !POWERFUL.includes(r) || r === p.orgRole).map((r) => <option key={r} value={r}>{ORG_ROLE_LABEL[r]}</option>)}
                  </select>
                  <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(p.id, () => sendResetLink(p.id), `A password reset link was sent to ${p.email}.`)}>{busy === p.id && <Spinner />}Send reset link</button>
                  <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(p.id, () => suspend(p.id, !p.suspended))}>{p.suspended ? "Reactivate" : "Suspend"}</button>
                </span>
              )}
            </li>
          ))}
        </ul>
      </Panel>

      {manage && invites.length > 0 && (
        <Panel title={`Waiting to join (${invites.length})`}>
          <ul className="rows">
            {invites.map((i, n) => (
              <li key={i.id} data-reveal="row" style={{ "--i": n } as React.CSSProperties} className="flex flex-wrap items-center gap-4 py-4">
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">{i.email}<Pill tone={ROLE_TONE[i.orgRole]}>{ORG_ROLE_LABEL[i.orgRole]}</Pill>
                    {i.expired ? <Pill tone="bad">Expired</Pill> : <span className="text-[13px] font-normal text-faint">link works until {day(i.expiresAt)}</span>}</span>
                </span>
                {(grant || !POWERFUL.includes(i.orgRole)) && (
                  <span className="flex gap-2">
                    <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(i.id, () => resend(i.id), "A fresh link was sent.")}>{busy === i.id && <Spinner />}Resend</button>
                    <button className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(i.id, () => cancelInvite(i.id), "Invitation cancelled.")}>Cancel</button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </Panel>
      )}

      {manage ? (
        <Panel title="Invite someone">
          <form ref={form} className="grid max-w-3xl gap-6" onSubmit={(e) => {
            e.preventDefault();
            const fd = new FormData(e.currentTarget);
            run("invite", async () => { const r = await invite({ email: String(fd.get("email")), orgRole: String(fd.get("orgRole")) }); if (r.ok) form.current?.reset(); return r; }, "Invitation sent. They choose their own password.");
          }}>
            <Field label="Work email"><input name="email" type="email" required className="field font-normal" placeholder="name@company.com" /></Field>
            <fieldset>
              <legend className="t-label">Role</legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {grantable.map((r) => (
                  <label key={r} className="flex cursor-pointer items-start gap-3 p-4 shadow-[inset_0_0_0_1px_var(--color-hair)] transition-shadow has-[:checked]:shadow-[inset_0_0_0_1px_var(--color-ink)]">
                    <input type="radio" name="orgRole" value={r} defaultChecked={r === "maker"} className="mt-1" />
                    <span><b>{ORG_ROLE_LABEL[r]}</b><span className="mt-0.5 block text-[13px] text-muted">{ORG_ROLE_BLURB[r]}</span></span>
                  </label>
                ))}
              </div>
              {!grant && <p className="mt-3 text-[13px] text-muted">Only the owner can invite an approver or an admin, because they carry money and access power.</p>}
            </fieldset>
            <div><button disabled={pending} className="btn btn-primary">{busy === "invite" ? <Spinner /> : <Icon name="email" className="h-4 w-4" />}Send invitation</button>
              <span className="ml-3 text-[13px] text-muted">They get an emailed link, set their own password and two-step verification. The link works once for 10 days.</span></div>
          </form>
        </Panel>
      ) : <p className="text-muted">Only an owner or admin can invite or change people.</p>}

      {owner && (
        <Panel title="Approvals and ownership">
          <div className="grid max-w-3xl gap-8">
            <label className="flex items-start gap-3">
              <input type="checkbox" checked={dual} disabled={pending} onChange={(e) => run("dual", () => setDual(e.target.checked), e.target.checked ? "Dual control is on." : "Dual control is off.")} className="mt-1" />
              <span><b>Require a second approver for everything</b><span className="mt-0.5 block text-[13px] text-muted">Off: approvers and the owner commit on their own, and makers send requests for approval. On: every commitment, even yours, waits for a different approver. Large amounts always need a second person either way.</span></span>
            </label>
            <div className="border-t border-hair pt-6">
              <p className="t-title">Transfer ownership</p>
              {transfer && transfer.toId !== me.id ? (
                <p className="mt-1 text-muted">Offered to <b>{transfer.toName}</b>; it stands until {day(transfer.expiresAt)}. <button className="m-link font-semibold" disabled={pending} onClick={() => run("co", cancelOwnerOffer, "Offer withdrawn.")}>Withdraw</button></p>
              ) : (
                <>
                  <p className="mt-1 text-[13px] text-muted">Offer the company to an admin or approver. Nothing changes until they accept, and then you become an admin.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {people.filter((p) => !p.you && !p.suspended && POWERFUL.includes(p.orgRole)).map((p) => (
                      <button key={p.id} className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run("o" + p.id, () => offerOwner(p.id), `Offer sent to ${p.name}.`)}>Offer to {p.name}</button>
                    ))}
                    {!people.some((p) => !p.you && !p.suspended && POWERFUL.includes(p.orgRole)) && <span className="text-[13px] text-faint">Invite an admin or approver first.</span>}
                  </div>
                </>
              )}
            </div>
          </div>
        </Panel>
      )}
    </>
  );
}
