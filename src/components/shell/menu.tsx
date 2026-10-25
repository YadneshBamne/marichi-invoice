"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { CSSProperties } from "react";
import { authClient } from "@/lib/auth-client";
import { switchTo } from "@/app/(app)/switch-company";
import { ORG_ROLE_LABEL, type OrgRole } from "@/server/permissions";
import type { Section } from "./nav";
import { ROLE_META } from "./nav";
import { kybStatus, type Workspace } from "./sidebar";
import { ThemeSwitch } from "./theme-switch";

const at = (i: number) => ({ "--i": i }) as CSSProperties;

/**
 * What the full-screen menu holds for a signed-in person: who and where (workspace, company switcher, verification status, account links, theme),
 * the navigation groups as big links, and the help links. Everything the old sidebar, help menu and account menu did.
 */
export function AppMenu({ sections, badges, ws, user, roleLabel, companies, staff, onClose, onTour, onShortcuts }: {
  sections: Section[]; badges: Record<string, number>; ws: Workspace; user: { name: string; email: string }; roleLabel: string;
  companies: { id: string; name: string; kind: string | null; active: boolean }[]; staff: boolean; onClose: () => void; onTour: () => void; onShortcuts: () => void;
}) {
  const path = usePathname();
  const meta = ROLE_META[ws.role] ?? ROLE_META.seller;
  const kyb = ws.kyb && !staff ? kybStatus(ws.kyb) : null;
  const active = (href: string) => path === href || (href !== "/dashboard" && href !== "/admin" && path.startsWith(href + "/"));
  let n = 0;
  const link = "m-link";
  const act = (fn: () => void) => () => { onClose(); fn(); };

  return (
    <div className="mn__body">
      {/* Who and where: the left rail */}
      <div className="mn__who">
        <div data-tour="workspace" data-reveal-menu style={at(n++)}>
          <p className="t-label mn__muted">{meta.workspace}</p>
          <p className="t-title mt-2 break-words">{ws.business ?? user.name}</p>
          <p className="mt-1 text-[14px] mn__muted">{roleLabel}</p>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
            {kyb ? <span className={`sd sd--${kyb.dot}`}>{kyb.label} <span className="mn__muted">KYB</span></span> : <span className="mn__muted">Staff account</span>}
            {ws.orgRole && !staff && <span className="mn__tag">{ORG_ROLE_LABEL[ws.orgRole as OrgRole] ?? ws.orgRole}</span>}
          </p>
        </div>

        {companies.length > 1 && (
          <div data-reveal-menu style={at(n++)}>
            <p className="t-label mn__muted mb-2">Your companies</p>
            <ul className="grid gap-1.5">
              {companies.map((c) => (
                <li key={c.id}>
                  <button type="button" disabled={c.active} className={`${link} text-left text-[15px] ${c.active ? "cursor-default opacity-100" : ""}`} aria-current={c.active ? "true" : undefined}
                    onClick={async () => { const r = await switchTo(c.id); if (r.ok) { onClose(); window.location.href = "/dashboard"; } }}>
                    {c.name}{c.active ? " (current)" : ""}<span className="mn__muted font-normal capitalize">{c.active || !c.kind ? "" : ` · ${c.kind}`}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div data-tour="user-menu" data-reveal-menu style={at(n++)}>
          <p className="t-label mn__muted">Signed in as</p>
          <p className="mt-1 text-[15px] font-semibold">{user.name}</p>
          <p className="break-all text-[14px] mn__muted">{user.email}</p>
          <ul className="mt-3 grid gap-1.5 text-[15px]">
            <li><Link className={link} href="/settings/profile" onClick={onClose}>Profile</Link></li>
            <li><Link className={link} href="/settings/security" onClick={onClose}>Security</Link></li>
            <li><Link className={link} href="/settings/notifications" onClick={onClose}>Notification settings</Link></li>
            <li><Link className={link} href="/settings/privacy" onClick={onClose}>Privacy</Link></li>
            <li><button type="button" className={link} onClick={act(onTour)}>Replay product tour</button></li>
          </ul>
        </div>

        <div data-reveal-menu style={at(n++)}><ThemeSwitch /></div>

        <div data-reveal-menu style={at(n++)}>
          <button type="button" className="btn btn-sm !bg-transparent !text-white shadow-[inset_0_0_0_1px_#fff] [&::before]:!bg-p-600" onClick={async () => { await authClient.signOut(); window.location.href = "/login"; }}>Sign out</button>
        </div>
      </div>

      {/* The navigation groups: big links */}
      <nav aria-label="Primary" className="mn__groups">
        {sections.map((s) => (
          <div key={s.label} className="mn__group" data-reveal-menu style={at(n++)}>
            <h2 className="t-label">{s.label}</h2>
            <ul>
              {s.items.map((i) => (
                <li key={i.href} className="mn__item">
                  <Link href={i.href} onClick={onClose} data-tour={i.tour} aria-current={active(i.href) ? "page" : undefined} className="m-link-3">{i.label}</Link>
                  {!!badges[i.href] && <span className="mn__badge" aria-label={`${badges[i.href]} waiting`}>{badges[i.href]}</span>}
                  {i.soon && <span className="mn__tag">Soon</span>}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div data-tour="help" className="mn__foot" data-reveal-menu style={at(n++)}>
        <span className="t-label mn__muted">Help</span>
        <button type="button" className={link} onClick={act(onTour)}>Take the product tour</button>
        <Link className={link} href={staff ? "/admin/support" : "/support"} onClick={onClose}>{staff ? "Support queue" : "Contact support"}</Link>
        <Link className={link} href="/grievance" onClick={onClose}>Grievance redressal</Link>
        <button type="button" className={link} onClick={act(onShortcuts)}>Keyboard shortcuts</button>
        <span className="mn__muted">Documentation <span className="mn__tag">Soon</span></span>
      </div>
    </div>
  );
}
