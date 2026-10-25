"use client";
import { useActionState, useState } from "react";
import { Alert, Spinner } from "@/components/ui/forms";
import { Field } from "@/components/ui/page";
import { EVENT_TYPES } from "@/server/erp/events";
import { newEndpoint, newKey, type Secret } from "./actions";

/** A secret that is shown exactly once. */
function Reveal({ s }: { s: NonNullable<Secret["secret"]> }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="anim-pop m-surface p-5">
      <p className="t-label">Your {s.label.toLowerCase()}. Copy it now: it will not be shown again.</p>
      <p className="mt-3 flex flex-wrap items-center gap-3 font-mono text-[13px]">
        <span className="break-all">{s.value}</span>
        <button type="button" className="m-link ml-auto font-sans text-sm font-semibold" onClick={() => { navigator.clipboard?.writeText(s.value); setCopied(true); }}>{copied ? "Copied" : "Copy"}</button>
      </p>
    </div>
  );
}

export function NewKeyForm() {
  const [state, action, pending] = useActionState<Secret, FormData>(newKey, {});
  return (
    <div className="grid gap-4">
      <form action={action} className="flex flex-wrap items-end gap-4">
        <Field label="Name" className="min-w-56 flex-1"><input name="name" required minLength={2} placeholder="e.g. Tally sync" className="field font-normal" /></Field>
        <button disabled={pending} className="btn btn-primary">{pending && <Spinner />}Create key</button>
      </form>
      {state.error && <Alert>{state.error}</Alert>}
      {state.secret && <Reveal s={state.secret} />}
    </div>
  );
}

export function NewEndpointForm() {
  const [state, action, pending] = useActionState<Secret, FormData>(newEndpoint, {});
  return (
    <div className="grid gap-4">
      <form action={action} className="grid gap-6">
        <Field label="Address that will receive events"><input name="url" required placeholder="https://erp.yourcompany.com/marichi-webhook" className="field font-normal" /></Field>
        <fieldset>
          <legend className="t-label">Events <span className="font-normal text-muted">(none ticked means all)</span></legend>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">{EVENT_TYPES.filter((e) => e !== "ping").map((e) => <label key={e} className="flex items-center gap-2"><input type="checkbox" name="events" value={e} />{e}</label>)}</div>
        </fieldset>
        <div><button disabled={pending} className="btn btn-primary">{pending && <Spinner />}Add endpoint</button></div>
      </form>
      {state.error && <Alert>{state.error}</Alert>}
      {state.secret && <Reveal s={state.secret} />}
    </div>
  );
}
