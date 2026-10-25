import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "./icons";
import { Ghost, Ledger } from "./ledger";
import { PageHead } from "./page";
import { SiteBar } from "../shell/site-bar";

/** Round logo and wordmark, linking home. */
export function Brand({ className = "" }: { light?: boolean; className?: string }) {
  return (
    <Link href="/" className={`flex items-center gap-3 ${className}`} aria-label="MarichiInvoice home">
      <Logo className="h-9 w-9" />
      <span className="t-title">MarichiInvoice</span>
    </Link>
  );
}

/** The website's top bar: round logo, Log in, Create an account, and the Menu that opens the full-screen links. Sticky in the flow, so a page that starts with its own section sits under it. */
export function PublicHeader() {
  return <SiteBar flow />;
}

/** The website's footer idea: tagline, small links, and the big grey wordmark halves in the corners behind the page. */
export function PublicFooter() {
  return (
    <>
      <footer className="ft">
        <div className="ft__in">
          <p className="t-label">MarichiInvoice<br /><span className="font-normal text-muted">Invoice financing for enterprises and the suppliers who sell to them</span></p>
          <nav aria-label="Footer">
            <ul className="ft__links text-[15px]">
              <li><a className="m-link" href="/#month">How it works</a></li>
              <li><a className="m-link" href="/#prices">Pricing</a></li>
              <li><a className="m-link" href="/#faq">Questions</a></li>
              <li><a className="m-link" href="/#contact">Contact</a></li>
            </ul>
            <ul className="ft__links mt-3 text-[15px]">
              <li><Link className="m-link" href="/for/seller">For suppliers</Link></li>
              <li><Link className="m-link" href="/for/buyer">For buyers</Link></li>
              <li><Link className="m-link" href="/for/financier">For financiers</Link></li>
              <li><Link className="m-link" href="/grievance">Grievances</Link></li>
              <li><Link className="m-link" href="/terms">Terms</Link></li>
              <li><Link className="m-link" href="/privacy">Privacy</Link></li>
            </ul>
          </nav>
        </div>
        <p className="t-label flex flex-wrap justify-between gap-x-6 pb-4 font-normal text-muted"><span>&copy; {new Date().getFullYear()} Marichi Labs · MarichiInvoice</span></p>
      </footer>
      <Ghost />
    </>
  );
}

/** One ruled row for public pages: an optional rail on the left (contents, labels), the content on the right. */
function PublicRow({ rail, max, children }: { rail?: ReactNode; max: string; children: ReactNode }) {
  return (
    <div className="lr-c" data-ledger>
      <div className="lr">
        <span aria-hidden data-reveal="rule" className="lr__line" />
        {rail && <aside className="lr__label"><div className="sticky top-24">{rail}</div></aside>}
        <div className="lr__main"><div className="lr__body pt-8"><div className={max}>{children}</div></div></div>
      </div>
    </div>
  );
}

/** Frame for simple signed-out content pages (grievance, terms, privacy): the top bar and footer around a ledger row. `rail` fills the left rail. */
export function PublicFrame({ wide, doc, rail, children }: { wide?: boolean; doc?: boolean; rail?: ReactNode; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteBar />
      <Ledger className="w-full flex-1">
        <main id="main" className="ledger-in">
          <div className="page-in"><PublicRow rail={rail} max={doc ? "max-w-[56rem]" : wide ? "max-w-3xl" : "max-w-md"}>{children}</PublicRow></div>
        </main>
        <PublicFooter />
      </Ledger>
    </div>
  );
}

const POINTS = [
  { t: "Two-factor sign-in on every account", d: "Staff and customers alike." },
  { t: "Buyer-confirmed invoices", d: "Nothing is financed until the buyer confirms it." },
  { t: "Auditable by design", d: "Double-entry ledger, daily reconciliation, full audit log." },
];

/** Sign-in, sign-up and recovery in the ledger layout: the top bar, a display title, three promises in the rail and the form in the wide column. */
export function AuthLayout({ title, sub, wide, children, footer }: { title: string; sub?: string; wide?: boolean; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteBar />
      <Ledger className="w-full flex-1">
        <main id="main" className="ledger-in">
          <div className="page-in">
            <PageHead title={title} sub={sub} eyebrow="MarichiInvoice" />
            <div className="lr-c" data-ledger>
              <div className="lr">
                <span aria-hidden data-reveal="rule" className="lr__line" />
                <aside className="lr__label hidden md:block">
                  <ul className="grid gap-5 pt-1">
                    {POINTS.map((p) => <li key={p.t}><p className="t-label">{p.t}</p><p className="mt-1 text-[13.5px] text-muted">{p.d}</p></li>)}
                  </ul>
                </aside>
                <div className="lr__main">
                  <div className="lr__body">
                    <div className={wide ? "max-w-[34rem]" : "max-w-[26rem]"}>
                      {children}
                      {footer && <div className="mt-8 text-[15px] text-muted">{footer}</div>}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
        <footer className="ft">
          <div className="ft__in">
            <p className="t-label">&copy; {new Date().getFullYear()} Marichi Labs</p>
            <nav aria-label="Footer" className="ft__links text-[15px]">
              <Link className="m-link" href="/terms">Terms</Link>
              <Link className="m-link" href="/privacy">Privacy</Link>
              <Link className="m-link" href="/grievance">Grievance redressal</Link>
            </nav>
          </div>
        </footer>
      </Ledger>
      <Ghost />
    </div>
  );
}
