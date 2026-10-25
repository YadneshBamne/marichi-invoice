import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { getPreferences, setPreference } from "@/server/notify";
import { requestPhoneOtp, verifyPhoneOtp } from "@/server/notify/phone";
import { Field, Panel, StatusDot } from "@/components/ui/page";
import { PushToggle } from "./push-toggle";

async function savePrefs(fd: FormData) {
  "use server";
  const u = await requireUser();
  await setPreference(db, u.id, "email", fd.get("email") === "on");
  await setPreference(db, u.id, "sms", fd.get("sms") === "on");
  await setPreference(db, u.id, "whatsapp", fd.get("whatsapp") === "on"); // WhatsApp is opt-in: unticked means off
  revalidatePath("/settings/notifications");
}
async function sendCode(fd: FormData) {
  "use server";
  const u = await requireUser();
  await requestPhoneOtp(db, u.id, z.string().trim().parse(fd.get("phone")));
  revalidatePath("/settings/notifications");
}
async function verify(fd: FormData) {
  "use server";
  const u = await requireUser();
  await verifyPhoneOtp(db, u.id, z.string().trim().parse(fd.get("code")));
  revalidatePath("/settings/notifications");
}

export default async function NotificationSettings() {
  const u = await requireUser();
  const [me] = await db.select({ phone: users.phone, verified: users.phoneVerified }).from(users).where(eq(users.id, u.id));
  const prefs = await getPreferences(db, u.id);

  return (
    <>
      <Panel title="Mobile number" sub="For SMS and WhatsApp">
        <div className="grid max-w-xl gap-6">
          {me.phone && <p>{me.phone} <span className="ml-3"><StatusDot tone={me.verified ? "done" : "wait"}>{me.verified ? "verified" : "not verified"}</StatusDot></span></p>}
          <form action={sendCode} className="flex flex-wrap items-end gap-4">
            <Field label="Mobile number" className="min-w-56 flex-1"><input name="phone" placeholder="+919876543210" required className="field font-normal" /></Field>
            <button className="btn btn-ghost btn-sm">Send code</button>
          </form>
          {me.phone && !me.verified && (
            <form action={verify} className="flex flex-wrap items-end gap-4">
              <Field label="Code from the message" className="min-w-56 flex-1"><input name="code" inputMode="numeric" placeholder="6-digit code" required className="field font-normal" /></Field>
              <button className="btn btn-primary btn-sm">Verify</button>
            </form>
          )}
        </div>
      </Panel>

      <Panel title="Channels" sub="Where we reach you">
        <form action={savePrefs} className="grid max-w-2xl gap-3">
          <label className="flex items-center gap-3"><input name="email" type="checkbox" defaultChecked={prefs.email} />Email</label>
          <label className="flex items-center gap-3"><input name="sms" type="checkbox" defaultChecked={prefs.sms} />SMS</label>
          <label className="flex items-center gap-3"><input name="whatsapp" type="checkbox" defaultChecked={prefs.whatsapp} disabled={!me.verified} />WhatsApp</label>
          <p className="mt-2 text-muted">WhatsApp is off until you tick it, and only works with a verified mobile number{me.verified ? "" : " (verify yours first)"}. We message that number on WhatsApp, so it must have WhatsApp.</p>
          <p className="text-muted">Important notices (payouts, payment due or overdue, legal notices) are always sent on every channel you have, except WhatsApp, which needs your tick.</p>
          <div className="mt-3"><button className="btn btn-primary btn-sm">Save</button></div>
        </form>
      </Panel>

      <PushToggle />

      <p className="text-muted">Looking for past messages? They&apos;re in your <a className="m-link" href="/notifications">notification inbox</a>.</p>
    </>
  );
}
