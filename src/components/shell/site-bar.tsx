"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useState, type CSSProperties } from "react";
import { Logo } from "@/components/ui/icons";
import { Bar, MenuButton, Overlay } from "./overlay";

// The signed-out top bar: the website's own bar (round logo, Log in, Create an account, Menu) and its full-screen menu.
// "/#..." links go to sections of the marketing page, so they are plain anchors (the home page is a static file, not an app route).
const GROUPS: { label: string; items: [string, string, boolean?][] }[] = [
  { label: "Product", items: [["How it works", "/#month", true], ["Who uses it", "/#clients", true], ["Pricing", "/#prices", true], ["Questions", "/#faq", true], ["Contact", "/#contact", true]] },
  { label: "For", items: [["Suppliers", "/for/seller"], ["Buyers", "/for/buyer"], ["Financiers", "/for/financier"]] },
  { label: "Company", items: [["Grievances", "/grievance"], ["Terms", "/terms"], ["Privacy", "/privacy"]] },
];
const at = (i: number) => ({ "--i": i }) as CSSProperties;

/** `flow` keeps the bar in the page flow (sticky) for pages whose own sections start at the top; otherwise it floats over the page like the website's. */
export function SiteBar({ flow }: { flow?: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [seen, setSeen] = useState(path);
  if (seen !== path) { setSeen(path); if (open) setOpen(false); }
  const close = useCallback(() => setOpen(false), []);
  let n = 0;
  return (
    <>
      <Bar flow={flow}>
        <a href="/" className="tb__logo" aria-label="MarichiInvoice, home"><Logo className="h-full w-full" /></a>
        <div className="tb__acts">
          <Link href="/login" className="m-btn-3 m-btn-3--ghost">Log in</Link>
          <Link href="/signup" className="m-btn-3">Create an account</Link>
          <MenuButton open={open} onClick={() => setOpen(true)} controls="site-menu" />
        </div>
      </Bar>
      <Overlay id="site-menu" open={open} onClose={close} label="Menu" home="/">
        <div className="mn__body">
          <div className="mn__who">
            <div data-reveal-menu style={at(n++)}>
              <p className="t-label mn__muted">MarichiInvoice</p>
              <p className="t-title mt-2">Invoice financing for enterprises and the suppliers who sell to them</p>
            </div>
            <div data-reveal-menu style={at(n++)} className="grid gap-1.5 text-[15px]">
              <Link className="m-link" href="/login" onClick={close}>Log in</Link>
              <Link className="m-link" href="/signup" onClick={close}>Create an account</Link>
            </div>
          </div>
          <nav aria-label="Main" className="mn__groups">
            {GROUPS.map((g) => (
              <div key={g.label} className="mn__group" data-reveal-menu style={at(n++)}>
                <h2 className="t-label">{g.label}</h2>
                <ul>
                  {g.items.map(([label, href, anchor]) => (
                    <li key={href} className="mn__item">
                      {anchor ? <a className="m-link-3" href={href} onClick={close}>{label}</a> : <Link className="m-link-3" href={href} onClick={close} aria-current={path === href ? "page" : undefined}>{label}</Link>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </Overlay>
    </>
  );
}
