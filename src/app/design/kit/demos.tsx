"use client";
import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Alert, PasswordInput, SubmitButton } from "@/components/ui/forms";
import { Field } from "@/components/ui/page";

// The few kit pieces that need a browser: a dialog, the password field, a submit button in its pending state.
export function DialogDemo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button className="btn btn-ghost" onClick={() => setOpen(true)}>Open a dialog</button>
      <Dialog open={open} onClose={() => setOpen(false)} label="Example dialog" className="max-w-md">
        <div className="p-6">
          <h2 className="t-title">Confirm the payout</h2>
          <p className="mt-2 text-muted">Dialogs are square, outlined in black, and trap focus. Escape or a click outside closes them.</p>
          <div className="mt-5"><Field label="Reason"><input className="field" placeholder="Why are you doing this?" /></Field></div>
          <div className="mt-6 flex justify-end gap-3"><button className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancel</button><button className="btn btn-primary btn-sm" onClick={() => setOpen(false)}>Confirm</button></div>
        </div>
      </Dialog>
    </>
  );
}

export function FormDemo() {
  const [pending, setPending] = useState(false);
  return (
    <form className="grid max-w-md gap-5" onSubmit={(e) => { e.preventDefault(); setPending(true); setTimeout(() => setPending(false), 1500); }}>
      <PasswordInput label="Password" name="pw" defaultValue="correct horse" autoComplete="off" hint={<a className="m-link text-[13px]" href="#">Forgot password?</a>} />
      <Alert tone="bad">That password did not work. Try again.</Alert>
      <Alert tone="good">Your password was changed.</Alert>
      <Alert tone="info">We sent a code to your phone.</Alert>
      <SubmitButton pending={pending}>{pending ? "Signing in" : "Log in (click to see pending)"}</SubmitButton>
    </form>
  );
}
