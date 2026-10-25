import type { ReactNode } from "react";

/** One money figure in display numerals under a ruled label: an offer's advance, fee, discount. `big` is the figure the seller decides on. */
export function Fig({ label, value, note, big }: { label: ReactNode; value: ReactNode; note?: ReactNode; big?: boolean }) {
  return (
    <div className="min-w-0 border-t border-ink pt-3" data-reveal="up">
      <p className="t-label text-muted">{label}</p>
      <p className="t-num mt-3 break-words" style={{ fontSize: big ? "clamp(30px, 3.2vw, 52px)" : "clamp(20px, 1.9vw, 28px)" }}>{value}</p>
      {note && <p className="mt-2 text-[13.5px] text-muted">{note}</p>}
    </div>
  );
}

/** The "I have read it" tick box that sits above an accept button. */
export function Ack({ children, small }: { children: ReactNode; small?: boolean }) {
  return (
    <label className={`flex items-start gap-3 text-muted ${small ? "max-w-[22rem] text-left text-[13px]" : "max-w-[62ch] text-[14px]"}`}>
      <input name="ack" type="checkbox" className="mt-0.5" /><span>{children}</span>
    </label>
  );
}
