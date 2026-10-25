import Link from "next/link";
import type { ReactNode } from "react";
import { Icon } from "./icons";

import { Panel, StatusDot, type Dot } from "./page";
export { PageHead } from "./page";

/** Kept for the dashboards: a Panel with the same API as before. */
export function Card({ title, action, className = "", tour, children }: { title?: string; action?: ReactNode; className?: string; tour?: string; children: ReactNode }) {
  return <Panel title={title} action={action} className={className} tour={tour}>{children}</Panel>;
}

const TONES = { neutral: "pill--neutral", good: "", warn: "", bad: "pill--bad", info: "pill--neutral" } as const;
export type Tone = keyof typeof TONES;
/** Which dot a tone gets when it is used as a status: good is black, warn and info are a ring, bad is red. */
export const toneDot = (t?: Tone): Dot => (t === "good" ? "done" : t === "bad" ? "bad" : t === "warn" || t === "info" ? "wait" : "none");
/** A small outlined tag. Red outline when the tone is bad. */
export const Pill = ({ tone = "neutral", children }: { tone?: Tone; children: ReactNode }) => <span className={`pill ${TONES[tone]}`}>{children}</span>;

/**
 * A key figure: a label on a ruled line, a big numeral that counts up when it scrolls into view, and a note with a status dot (`tone`).
 * `hero` makes it a black tile; `href` makes the whole figure a link with an arrow.
 */
export function Stat({ label, value, note, tone, hero, href }: { label: string; value: string; note?: string; tone?: Tone; hero?: boolean; href?: string }) {
  const body = (
    <>
      <div className="stat__label t-label"><span>{label}</span>{href && <span className="stat__arrow"><Icon name="arrow" className="h-3.5 w-3.5" /></span>}</div>
      <div className="stat__num t-num" data-reveal="count">{value}</div>
      {note && <div className="stat__note">{tone && tone !== "neutral" ? <StatusDot tone={toneDot(tone)}>{note}</StatusDot> : note}</div>}
    </>
  );
  const cls = `stat ${hero ? "stat--hero" : ""}`;
  return href ? <Link href={href} className={`${cls} stat--link`}>{body}</Link> : <div className={cls}>{body}</div>;
}

/** Wrap several Stats: a responsive row of figures. */
export const StatGrid = ({ children, tour }: { children: ReactNode; tour?: string }) => <div data-tour={tour} className="stat-grid">{children}</div>;

export const Empty = ({ children }: { children: ReactNode }) => <p className="es text-muted">{children}</p>;
