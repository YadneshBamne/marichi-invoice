import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";
import { LedgerRow } from "./ledger";
import { LineReveal, splitTitle } from "./motion";

export { Ledger, LedgerRow } from "./ledger";

/* The page system. Every screen is built from these, so spacing, headers and tables look the same everywhere. */

/** Page title: big display type in stepped lines that rise out of a mask, a short line of text, and the page's actions. `eyebrow` (or a `back` link) sits in the rail. */
export function PageHead({ title, sub, back, eyebrow, children }: { title: string; sub?: ReactNode; back?: { href: string; label: string }; eyebrow?: ReactNode; children?: ReactNode }) {
  return (
    <header className="ph">
      <div className="ph__eyebrow t-label">
        {back ? <Link href={back.href} className="m-link"><Icon name="chevron-left" className="h-3.5 w-3.5" />{back.label}</Link> : eyebrow ? <span className="text-faint">{eyebrow}</span> : null}
      </div>
      <h1 className="t-display ph__title" aria-label={title}><LineReveal lines={splitTitle(title)} /></h1>
      {sub && <p className="ph__sub" data-reveal="up" style={{ "--d": 250 } as React.CSSProperties}>{sub}</p>}
      {children && <div className="ph__acts" data-reveal="up" style={{ "--d": 350 } as React.CSSProperties}>{children}</div>}
    </header>
  );
}

/** A ruled section: the title in the left rail, the content in the wide column. With `flush` the content runs edge to edge (tables, lists). */
export function Panel({ title, sub, action, flush, className = "", tour, children }: { title?: ReactNode; sub?: ReactNode; action?: ReactNode; flush?: boolean; className?: string; tour?: string; children: ReactNode }) {
  return <LedgerRow label={title} sub={sub} action={action} flush={flush} className={className} tour={tour}>{children}</LedgerRow>;
}

export type Col<T> = { h: ReactNode; cell: (row: T, i: number) => ReactNode; align?: "right" | "center"; className?: string };

/** Data grid: hairline ledger rows, labels as column heads, numbers right-aligned in tabular figures. Rows rise in as they scroll into view; scrolls sideways on small screens. */
export function DataTable<T>({ cols, rows, rowKey, empty }: { cols: Col<T>[]; rows: T[]; rowKey: (r: T) => string; empty?: ReactNode }) {
  if (rows.length === 0) return <div className="dt-empty">{empty ?? "Nothing to show."}</div>;
  const al = (a?: string) => (a === "right" ? "text-right" : a === "center" ? "text-center" : "text-left");
  return (
    <div className="overflow-x-auto overflow-y-clip">
      <table className="dt">
        <thead><tr>{cols.map((c, n) => <th key={n} scope="col" className={`${al(c.align)} ${c.className ?? ""}`}>{c.h}</th>)}</tr></thead>
        <tbody>{rows.map((r, i) => (
          <tr key={rowKey(r)} {...(i < 40 ? { "data-reveal": "row", style: { "--i": i } as React.CSSProperties } : {})}>{cols.map((c, n) => <td key={n} className={`${al(c.align)} ${c.className ?? ""}`}>{c.cell(r, i)}</td>)}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}

/** Link tabs, e.g. Open / Closed: text with the template's underline, red under the current one. */
export function Tabs({ items }: { items: { href: string; label: string; active: boolean; count?: number }[] }) {
  return (
    <nav className="tabs" aria-label="Views">
      {items.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined}>
          {t.label}{t.count !== undefined && <small>{t.count}</small>}
        </Link>
      ))}
    </nav>
  );
}

/**
 * A button that opens a small form in the browser's top layer. Unlike an absolutely placed dropdown it is never clipped by a
 * scrolling table, and a click outside or Escape closes it. `id` must be unique on the page (use the row's id).
 */
export function Pop({ id, label, cls = "btn btn-primary btn-sm", children }: { id: string; label: ReactNode; cls?: string; children: ReactNode }) {
  return (
    <>
      <button type="button" popoverTarget={id} className={cls}>{label}</button>
      <div id={id} popover="auto" className="pop">{children}</div>
    </>
  );
}

/** A labelled field for popover forms. Placeholders disappear as soon as you type, so they are never the only label. */
export function PopField({ label, children }: { label: ReactNode; children: ReactNode }) {
  return <label className="t-label block">{label}{children}</label>;
}

/** Label / value pairs on hairline rows. */
export function KV({ rows, cols = 1 }: { rows: [ReactNode, ReactNode][]; cols?: 1 | 2 }) {
  return (
    <dl className={`grid gap-x-12 text-[15px] ${cols === 2 ? "sm:grid-cols-2" : ""}`}>
      {rows.map(([k, v], i) => <div key={i} className={`grid grid-cols-[minmax(7rem,2fr)_3fr] gap-4 border-t border-hair py-3 first:border-t-0 first:pt-0 ${cols === 2 ? "sm:[&:nth-child(2)]:border-t-0 sm:[&:nth-child(2)]:pt-0" : ""}`}><dt className="text-muted">{k}</dt><dd className="min-w-0 font-medium">{v}</dd></div>)}
    </dl>
  );
}

/** A queue item on a grey sheet: header with title and meta, body, and an action footer. Used for reviews and approvals. */
export function ReviewCard({ title, meta, aside, children, actions }: { title: ReactNode; meta?: ReactNode; aside?: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <article className="m-surface overflow-hidden" data-reveal="up">
      <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 sm:px-6">
        <div className="min-w-0"><h3 className="t-title">{title}</h3>{meta && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-muted">{meta}</div>}</div>
        {aside && <div className="text-right">{aside}</div>}
      </div>
      {children && <div className="px-5 pt-4 pb-5 text-[15px] sm:px-6">{children}</div>}
      {actions && <footer className="border-t border-hair px-5 py-3 sm:px-6">{actions}</footer>}
      {!children && !actions && <div className="pb-5" />}
    </article>
  );
}

/** Label above, underline field below, optional hint under it. Put the input (class "field") or select inside. */
export function Field({ label, hint, className = "", children }: { label: ReactNode; hint?: ReactNode; className?: string; children: ReactNode }) {
  return <label className={`block ${className}`}><span className="t-label">{label}</span><span className="mt-1 block font-normal">{children}</span>{hint && <span className="mt-1.5 block text-[13px] font-normal text-muted">{hint}</span>}</label>;
}

const NOTICE = { info: "nt--info", good: "", warn: "nt--warn", bad: "nt--bad" } as const;
/** A grey square with a status dot: ring for information and warnings, black for good news, red when something is wrong. */
export function Notice({ tone = "info", children }: { tone?: keyof typeof NOTICE; children: ReactNode }) {
  return <p role={tone === "bad" || tone === "warn" ? "alert" : "status"} className={`nt ${NOTICE[tone]}`}>{children}</p>;
}

export function EmptyState({ icon = "check", title, children }: { icon?: string; title: string; children?: ReactNode }) {
  return (
    <div className="es" data-reveal="up">
      <span className="es__ring"><Icon name={icon} className="h-5 w-5" /></span>
      <p className="t-title">{title}</p>
      {children && <p className="max-w-md text-muted">{children}</p>}
    </div>
  );
}

/** What a status means at a glance: black dot = done, hollow ring = pending or in progress, red dot = needs attention. */
export type Dot = "done" | "wait" | "bad" | "none";
export function StatusDot({ tone, children }: { tone: Dot; children?: ReactNode }) {
  return <span className={`sd sd--${tone}`}>{children}</span>;
}

/** The many status words used across the product, and the dot each one gets. */
const STATUS_DOT: Record<string, Dot> = {
  paid: "done", succeeded: "done", approved: "done", eligible: "done", confirmed: "done", resolved: "done", closed: "done", cleared: "done", signed: "done", tied: "done", delivered: "done", sent: "done",
  financed: "wait", processing: "wait", open: "wait", in_progress: "wait", assigned: "wait", queued: "wait", under_review: "wait", submitted: "wait", pending: "wait", due: "wait", awaiting_customer: "wait", clarification: "wait", info_requested: "wait",
  overdue: "bad", failed: "bad", rejected: "bad", disputed: "bad", written_off: "bad", declined: "bad", confirmed_fraud: "bad", breached: "bad",
};
export const statusDot = (status: string): Dot => STATUS_DOT[status] ?? "none";
export function StatusPill({ status, label }: { status: string; label?: string }) {
  return <StatusDot tone={statusDot(status)}><span className="inline-block first-letter:uppercase">{label ?? status.replaceAll("_", " ")}</span></StatusDot>;
}
