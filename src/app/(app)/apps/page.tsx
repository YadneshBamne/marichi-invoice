import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db/client";
import { requireUser } from "@/server/rbac";
import { setApps } from "@/server/company/service";
import { can } from "@/server/permissions";
import { appsFor } from "@/lib/apps";
import { roadmapFor } from "@/lib/roadmap";
import { Icon } from "@/components/ui/icons";
import { PageHead, Panel, StatusDot } from "@/components/ui/page";

export const metadata = { title: "Apps" };

async function toggle(fd: FormData) {
  "use server";
  const u = await requireUser(["seller", "buyer", "financier"]);
  const f = z.object({ id: z.string(), on: z.enum(["1", "0"]) }).parse(Object.fromEntries(fd));
  const next = new Set(u.biz?.apps ?? []);
  if (f.on === "1") next.add(f.id); else next.delete(f.id);
  await setApps(db, { id: u.id, role: u.role, orgRole: u.orgRole, businessId: u.businessId }, [...next]);
  revalidatePath("/", "layout"); // the sidebar changes with it
}

export default async function Apps() {
  const u = await requireUser(["seller", "buyer", "financier"]);
  const manage = can(u, "apps.manage");
  const picked = new Set(u.biz?.apps ?? []);
  const mine = appsFor(u.role);
  const installed = (id: string, core?: boolean) => core || u.apps.has(id);
  const soon = roadmapFor(u.role);

  const Btn = ({ id, on, label, danger }: { id: string; on: boolean; label: string; danger?: boolean }) => (
    <form action={toggle}><input type="hidden" name="id" value={id} /><input type="hidden" name="on" value={on ? "1" : "0"} /><button className={`btn btn-sm ${danger ? "btn-ghost" : "btn-primary"}`}>{label}</button></form>
  );
  const ring = (icon: string, on: boolean) => <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border border-ink ${on ? "bg-ink text-page" : ""}`}><Icon name={icon} className="h-5 w-5" /></span>;

  return (
    <>
      <PageHead title="Apps" eyebrow="Your company" sub={manage ? "Switch on what your company uses. Changes apply to everyone straight away." : "The apps your company owner has switched on."} />

      <Panel title="Your apps" sub={`${mine.filter((a) => installed(a.id, a.core)).length} switched on`}>
        <ul className="rows">
          {mine.map((a, i) => {
            const on = installed(a.id, a.core);
            return (
              <li key={a.id} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="grid items-center gap-x-6 gap-y-3 py-5 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,14rem)_8.5rem]">
                {ring(a.icon, on)}
                <div className="min-w-0"><h2 className="t-title">{a.name}</h2><p className="mt-1 max-w-[56ch] text-[14.5px] text-muted">{a.blurb}</p></div>
                <StatusDot tone={on ? "done" : "none"}><span className="t-label">{a.core ? "Included" : on ? "Installed" : "Not installed"}</span></StatusDot>
                <div className="flex min-h-[34px] items-center md:justify-end">
                  {a.core ? <span className="text-[13px] text-muted">Always on</span> : manage ? (on ? <Btn id={a.id} on={false} label="Remove" danger /> : <Btn id={a.id} on label="Install" />) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </Panel>

      <Panel title="Coming soon" sub="Planned modules. Follow the ones you want to hear about.">
        <ul className="rows">
          {soon.map((s, i) => {
            const follow = picked.has(s.slug);
            return (
              <li key={s.slug} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="grid items-center gap-x-6 gap-y-3 py-5 md:grid-cols-[auto_minmax(0,1fr)_minmax(0,14rem)_8.5rem]">
                {ring(s.icon, false)}
                <div className="min-w-0"><h3 className="t-title">{s.title}</h3><p className="mt-1 max-w-[56ch] text-[14.5px] text-muted">{s.summary}</p></div>
                <div className="flex items-center gap-4"><span className="pill pill--neutral">Phase {s.phase}</span><a className="m-link" href={`/soon/${s.slug}`}>Details</a></div>
                <div className="flex min-h-[34px] items-center md:justify-end">{manage && <Btn id={s.slug} on={!follow} label={follow ? "Following" : "Follow"} danger={follow} />}</div>
              </li>
            );
          })}
        </ul>
      </Panel>
    </>
  );
}
