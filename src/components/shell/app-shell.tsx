"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { Icon, Logo } from "@/components/ui/icons";
import { Ghost, Ledger } from "@/components/ui/ledger";
import { Tour } from "@/components/tour/tour";
import { CRUMBS, ROLE_META, navFor } from "./nav";
import { NotificationMenu, type InboxItem } from "./menus";
import { AppMenu } from "./menu";
import { Bar, MenuButton, Overlay } from "./overlay";
import { CommandPalette } from "./palette";
import { type Workspace } from "./sidebar";
import { ORG_ROLE_LABEL, type OrgRole } from "@/server/permissions";

export type ShellProps = {
  user: { name: string; email: string; role: string; orgRole?: string };
  business: { name: string; kyb: string; logoUrl?: string | null } | null;
  apps?: string[]; // enabled company apps
  picked?: string[]; // owner's raw selection (includes followed roadmap modules)
  sandbox: boolean;
  badges: Record<string, number>;
  inbox: InboxItem[];
  companies?: { id: string; name: string; kind: string | null; active: boolean }[];
  tourSeen: boolean;
  menuOpen?: boolean; // start with the menu open (design previews)
  children: ReactNode;
};

// "/admin", "/seller", "/buyer" and "/soon" are routing prefixes, not pages, so they get no crumb of their own.
const PREFIXES = new Set(["/admin", "/seller", "/buyer", "/soon"]);

/** Where you are, as small labels beside the logo: Home / Invoices / Details. Each earlier step is a link. */
function Trail({ home, homeLabel, workspace }: { home: string; homeLabel: string; workspace: string }) {
  const path = usePathname();
  const parts = path.split("/").filter(Boolean);
  const crumbs = parts
    .map((p, i) => ({
      href: "/" + parts.slice(0, i + 1).join("/"),
      label: CRUMBS[p] ?? (/^[0-9a-f-]{8,}$/i.test(p) ? "Details" : p.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase())),
    }))
    .filter((c, i, a) => !(i < a.length - 1 && PREFIXES.has(c.href)) && c.href !== home);
  return (
    <nav aria-label="Breadcrumb" className="t-label">
      {crumbs.length === 0 ? <span aria-current="page" className="truncate">{workspace}</span> : (
        <>
          <Link href={home} className="hidden shrink-0 text-muted hover:text-ink sm:inline">{homeLabel}</Link>
          {crumbs.map((c, i) => (
            <span key={c.href} className={`min-w-0 items-center gap-1.5 ${i < crumbs.length - 1 ? "hidden sm:flex" : "flex"}`}>
              <span aria-hidden className="tb__sep hidden sm:inline">/</span>
              {i === crumbs.length - 1 ? <span aria-current="page" className="truncate">{c.label}</span> : <Link href={c.href} className="truncate text-muted hover:text-ink">{c.label}</Link>}
            </span>
          ))}
        </>
      )}
    </nav>
  );
}

export function AppShell({ user, business, apps, picked, sandbox, badges, inbox, companies, tourSeen, menuOpen, children }: ShellProps) {
  const router = useRouter();
  const path = usePathname();
  const [menu, setMenu] = useState(Boolean(menuOpen));
  const [seen, setSeen] = useState(path);
  const [palette, setPalette] = useState(false);
  const [keys, setKeys] = useState(false);
  const [tourOpen, setTourOpen] = useState(false);
  const sections = useMemo(() => navFor(user.role, { apps, picked, orgRole: user.orgRole }), [user.role, user.orgRole, apps, picked]);
  const meta = ROLE_META[user.role] ?? ROLE_META.seller;
  const staff = ["admin", "ops", "compliance"].includes(user.role);
  const ws: Workspace = { role: user.role, orgRole: user.orgRole, business: business?.name ?? null, kyb: business?.kyb ?? null, logoUrl: business?.logoUrl ?? null };
  const roleLabel = staff || !user.orgRole ? meta.label : `${ORG_ROLE_LABEL[user.orgRole as OrgRole] ?? ""} · ${meta.label}`;

  // The menu closes whenever you go somewhere (set during render, so there is no flash of the old page behind it).
  if (seen !== path) { setSeen(path); if (menu) setMenu(false); }
  const closeMenu = useCallback(() => setMenu(false), []);

  // Ctrl/Cmd+K opens search from anywhere. The tour opens/closes the menu through the shell:nav event.
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPalette((o) => !o); } };
    const nav = (e: Event) => setMenu(Boolean((e as CustomEvent<boolean>).detail));
    window.addEventListener("keydown", key); window.addEventListener("shell:nav", nav);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("shell:nav", nav); };
  }, []);

  const startTour = useCallback(() => setTourOpen(true), []);
  const openKeys = useCallback(() => setKeys(true), []);
  const actions = useMemo(() => [
    { label: "Take the product tour", icon: "play", run: startTour },
    { label: "Keyboard shortcuts", icon: "keyboard", run: () => setKeys(true) },
    ...(user.role === "seller" ? [{ label: "Upload an invoice", icon: "upload", run: () => router.push("/seller/invoices") }] : []),
    ...(!staff && (!apps || apps.includes("support")) ? [{ label: "Raise a support request", icon: "mail", run: () => router.push("/support") }] : []),
    { label: "Open grievance redressal", icon: "flag", run: () => router.push("/grievance") },
  ], [user.role, staff, apps, router, startTour]);

  return (
    <div data-role={user.role} className="min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:bg-page focus:px-4 focus:py-2 focus:shadow-pop">Skip to content</a>

      <Bar pinned={tourOpen}>
        <Link href={meta.home} className="tb__logo" aria-label={ws.business ? `${ws.business} home` : "MarichiInvoice home"}><Logo className="h-full w-full" /></Link>
        <div className="tb__trail"><Trail home={meta.home} homeLabel={staff ? "Console" : "Home"} workspace={meta.workspace} /></div>
        <div className="tb__acts">
          {sandbox && <span title="Integrations are simulated. No real money moves and no real KYC checks run." className="pill hidden md:inline-flex" data-tour="sandbox">Sandbox</span>}
          <button onClick={() => setPalette(true)} data-tour="search" aria-label="Search" className="m-btn-3 m-btn-3--ghost">
            <Icon name="search" className="h-4 w-4" /><span className="hidden sm:inline">Search</span><kbd className="hidden lg:inline">Ctrl K</kbd>
          </button>
          <NotificationMenu items={inbox} />
          <MenuButton open={menu} onClick={() => setMenu(true)} controls="app-menu" />
        </div>
      </Bar>

      <Overlay id="app-menu" open={menu} onClose={closeMenu} label="Menu" home={meta.home}>
        <AppMenu sections={sections} badges={badges} ws={ws} user={user} roleLabel={roleLabel} companies={companies ?? []} staff={staff} onClose={closeMenu} onTour={startTour} onShortcuts={openKeys} />
      </Overlay>

      <Ledger>
        <main id="main" className="app-main ledger-in">{children}</main>
        <footer className="ft">
          <div className="ft__in">
            <p className="t-label">&copy; {new Date().getFullYear()} Marichi Labs<br /><span className="font-normal text-muted">MarichiInvoice</span></p>
            <nav aria-label="Footer" className="ft__links text-[15px]">
              <Link className="m-link" href="/grievance">Grievance redressal</Link>
              <Link className="m-link" href="/terms">Terms</Link>
              <Link className="m-link" href="/privacy">Privacy</Link>
            </nav>
          </div>
        </footer>
      </Ledger>
      <Ghost />

      <CommandPalette open={palette} onClose={() => setPalette(false)} sections={sections} actions={actions} />
      <Dialog open={keys} onClose={() => setKeys(false)} label="Keyboard shortcuts" className="max-w-md">
        <div className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="t-title">Keyboard shortcuts</h2>
            <button onClick={() => setKeys(false)} aria-label="Close" className="m-icon m-icon--sm"><Icon name="close" className="h-4 w-4" /></button>
          </div>
          <dl className="mt-5 border-t border-ink text-[15px]">
            {([["Search pages and actions", "Ctrl K"], ["Close any dialog or menu", "Esc"], ["Next or previous tour step", "Right / Left"], ["Skip the tour", "Esc"]] as const).map(([a, k]) => (
              <div key={a} className="flex items-center justify-between border-b border-hair py-3"><dt>{a}</dt><dd><kbd>{k}</kbd></dd></div>
            ))}
          </dl>
          <p className="mt-3 text-xs text-faint">On a Mac, use Cmd instead of Ctrl.</p>
        </div>
      </Dialog>
      <Tour role={user.role} firstName={user.name.split(" ")[0]} autoStart={!tourSeen} open={tourOpen} onOpen={() => setTourOpen(true)} onClose={() => setTourOpen(false)} />
    </div>
  );
}
