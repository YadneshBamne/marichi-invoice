import type { ElementType, ReactNode } from "react";

/*
  The ledger grid, from the website: a thin black vertical rule sits at the left rail (--rail), labels hang in the rail
  and the content runs in the wide column to the right. On a phone the rail folds above the content and the rule is hidden.
*/

/** The page-wide container that carries the rule. The shell wraps every signed-in page in one; public pages wrap theirs. */
export function Ledger({ as, className = "", children }: { as?: ElementType; className?: string; children: ReactNode }) {
  const Tag = as ?? "div";
  return <Tag className={`ledger ${className}`}><span aria-hidden className="l-rule" />{children}</Tag>;
}

/**
 * One ruled section of a page: `label` (and a short `sub`) in the rail, `children` in the wide column, a black line on top that
 * grows in. `flush` runs the content edge to edge on the right (tables). `eyebrow` is a small step number or kicker above the label.
 * A `sub` longer than a short phrase goes above the content instead of squeezing into the rail.
 */
export function LedgerRow({ label, eyebrow, sub, action, flush, line = true, id, tour, className = "", children }: {
  label?: ReactNode; eyebrow?: ReactNode; sub?: ReactNode; action?: ReactNode; flush?: boolean; line?: boolean; id?: string; tour?: string; className?: string; children?: ReactNode;
}) {
  const short = typeof sub === "string" ? sub.length <= 44 : false;
  const head = label || eyebrow || (sub && short);
  return (
    <section id={id} data-tour={tour} className={`lr-c ${className}`}>
      <div className="lr">
        {line && <span aria-hidden data-reveal="rule" className="lr__line" />}
        {head && (
          <header className="lr__label">
            {eyebrow && <p className="t-label mb-1.5 text-faint">{eyebrow}</p>}
            {label && <h2 className="t-title">{label}</h2>}
            {sub && short && <p className="t-label lr__sub">{sub}</p>}
          </header>
        )}
        <div className="lr__main">
          {action && <div className="lr__act">{action}</div>}
          <div className={`lr__body ${flush ? "lr__body--flush" : ""}`}>
            {sub && !short && <p className={`lr__lede ${flush ? "lr__lede--flush" : ""}`}>{sub}</p>}
            {children}
          </div>
        </div>
      </div>
    </section>
  );
}

/** The big grey wordmark halves in the bottom corners, behind the content (the website's ghost). Pure CSS, decorative. */
export function Ghost() {
  return <div className="gh" aria-hidden="true"><span>Marichi</span><span>Invoice</span></div>;
}
