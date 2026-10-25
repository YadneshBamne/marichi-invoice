import type { ReactNode } from "react";
import { Icon } from "@/components/ui/icons";

/**
 * Progress for the sign-up, two-step and set-up flows: one ruled segment per step. Black line and a check when done, a thick red line on the
 * step you are on, a hairline ahead. Server-safe (no state), so client wizards and server pages both use it.
 */
export function Steps({ labels, current, label = "Progress" }: { labels: readonly string[]; current: number; label?: string }) {
  return (
    <ol aria-label={label} className="grid gap-x-4" style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
      {labels.map((s, n) => (
        <li key={s} aria-current={n === current ? "step" : undefined} className="relative pt-3">
          <span aria-hidden className={`absolute inset-x-0 top-0 ${n === current ? "h-[3px] bg-r-600" : n < current ? "h-px bg-ink" : "h-px bg-hair"}`} />
          <span className={`t-label flex items-center gap-1 ${n > current ? "text-faint" : ""}`}>
            {n < current ? <><Icon name="check" className="h-3.5 w-3.5" /><span className="sr-only">Done: </span></> : String(n + 1).padStart(2, "0")}
          </span>
          <span className={`mt-0.5 block text-[13.5px] leading-tight ${n === current ? "font-semibold" : "text-muted"}`}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

/**
 * A choice on a hairline row (the old selectable card): optional round icon, title, a line of help, and a dot on the right that is filled
 * when chosen. Works as a toggle (`aria-pressed`). Put several in a `ul` with `border-t border-ink` and a `border-b border-hair` on each `li`.
 */
export function Choice({ on, onClick, disabled, icon, title, tag, children }: { on: boolean; onClick: () => void; disabled?: boolean; icon?: string; title: ReactNode; tag?: ReactNode; children?: ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={on}
      className={`flex w-full items-start gap-4 px-3 py-4 text-left transition-colors duration-300 disabled:cursor-default ${on ? "bg-panel" : "hover:bg-panel"}`}>
      {icon && <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border border-ink transition-colors ${on ? "bg-ink text-page" : ""}`}><Icon name={icon} className="h-5 w-5" /></span>}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2 font-semibold">{title}{tag}</span>
        {children && <span className="mt-0.5 block text-[14px] font-normal text-muted">{children}</span>}
      </span>
      <span aria-hidden className={`mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full border-[1.5px] border-ink ${on ? "bg-ink" : ""}`} />
    </button>
  );
}
