import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/server/db/client";
import { users } from "@/server/db/schema";
import { requireUser } from "@/server/rbac";
import { Pill } from "@/components/ui/cards";
import { Field, KV, Panel, StatusDot } from "@/components/ui/page";
import { ROLE_META } from "@/components/shell/nav";

export const metadata = { title: "Profile" };

async function save(fd: FormData) {
  "use server";
  const u = await requireUser();
  const name = z.string().trim().min(2).max(80).parse(fd.get("name"));
  await db.update(users).set({ name }).where(eq(users.id, u.id));
  revalidatePath("/", "layout");
}

export default async function Profile() {
  const u = await requireUser();
  const [me] = await db.select({ phone: users.phone, verified: users.phoneVerified, created: users.createdAt }).from(users).where(eq(users.id, u.id));
  const meta = ROLE_META[u.role] ?? ROLE_META.seller;
  return (
    <>
      <Panel title="Your details">
        <form action={save} className="grid max-w-xl gap-6">
          <Field label="Full name"><input name="name" defaultValue={u.name} required minLength={2} className="field font-normal" /></Field>
          <Field label="Email" hint="Your sign-in email can't be changed here. Contact support if it needs to change."><input value={u.email} readOnly className="field font-normal text-muted" /></Field>
          <div><button className="btn btn-primary">Save changes</button></div>
        </form>
      </Panel>
      <Panel title="Account" sub="Add or verify your mobile number under Notifications.">
        <KV rows={[
          ["Account type", <Pill key="r">{meta.label}</Pill>],
          ["Mobile", me.phone ? <span key="m" className="inline-flex flex-wrap items-center gap-x-4 gap-y-1">{me.phone} <StatusDot tone={me.verified ? "done" : "wait"}>{me.verified ? "Verified" : "Unverified"}</StatusDot></span> : <span key="m" className="text-faint">Not added</span>],
          ["Member since", me.created.toLocaleDateString("en-IN", { dateStyle: "medium" })],
        ]} />
      </Panel>
    </>
  );
}
