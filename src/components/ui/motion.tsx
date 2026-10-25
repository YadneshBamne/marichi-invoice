import type { CSSProperties, ElementType, ReactNode } from "react";

/*
  Motion building blocks. They only render markup (data-reveal + CSS vars); the client component MotionRoot in motion-root.tsx
  watches the page and adds .is-in when an element enters the viewport. CSS hides things only once <html class="js"> is set,
  so server-rendered pages stay visible with no JavaScript and with reduced motion.
*/

export type RevealKind = "up" | "row" | "rule" | "bars" | "hbars" | "draw" | "wipe" | "board" | "count";

const vars = (o: Record<string, string | number | undefined>) => o as CSSProperties;

/** Fade-up on entering the viewport. `kind` picks another effect (see globals.css, Motion). `delay` is in milliseconds. */
export function Reveal({ as, kind = "up", delay, className, style, children }: { as?: ElementType; kind?: RevealKind; delay?: number; className?: string; style?: CSSProperties; children?: ReactNode }) {
  const Tag = as ?? "div";
  return <Tag data-reveal={kind} className={className} style={delay ? { ...style, ...vars({ "--d": delay }) } : style}>{children}</Tag>;
}

// Stepped indents for display lines: left of the rule, right of it, one step further.
const STEP = ["l-a", "l-b", "l-c"];

/**
 * Display text revealed line by line: each line sits in a mask and rises from below, one after another.
 * `lines` is one entry per visual line. With `indent` (default) the lines step like the website's headings: a, b, c.
 */
export function LineReveal({ lines, as, className = "", indent = true, delay = 0 }: { lines: ReactNode[]; as?: ElementType; className?: string; indent?: boolean; delay?: number }) {
  const Tag = as ?? "span";
  return (
    <Tag data-reveal="line" className={className} style={delay ? vars({ "--d": delay }) : undefined}>
      {lines.map((l, i) => (
        <span key={i} className={`ln ${indent ? (lines.length === 1 ? "l-b" : (STEP[i] ?? "l-b")) : ""}`}><span className="ln__i" style={vars({ "--l": i })}>{l}</span></span>
      ))}
    </Tag>
  );
}

/** Cut a title into short lines (at most 3) for LineReveal. Short titles stay on one line. */
export function splitTitle(title: string, max = 18): string[] {
  const words = title.trim().split(/\s+/);
  if (title.length <= max + 2) return [title];
  const lines: string[] = [];
  for (const w of words) {
    const last = lines.length - 1;
    if (last >= 0 && (lines[last].length + 1 + w.length <= max || lines.length >= 3)) lines[last] += " " + w;
    else lines.push(w);
  }
  return lines;
}

/** A line that grows from the left when it comes into view (the thin rules between sections). */
export function Rule({ className = "", delay }: { className?: string; delay?: number }) {
  return <span aria-hidden data-reveal="rule" className={`block h-px origin-left bg-ink ${className}`} style={delay ? vars({ "--d": delay }) : undefined} />;
}
