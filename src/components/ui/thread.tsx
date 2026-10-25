import type { ReactNode } from "react";

export type Msg = { id: string; authorRole: string; body: string; createdAt: Date; internal?: boolean };

/** A conversation as ruled entries: who and when in a label line, the message under it. Staff replies sit on grey, system notices are quiet, internal notes carry a red tag. */
export function Thread({ messages, who }: { messages: Msg[]; who: (m: Msg) => ReactNode }) {
  return (
    <ol className="border-t border-ink">
      {messages.map((m, i) => {
        const system = m.authorRole === "system";
        const staff = ["ops", "admin", "compliance"].includes(m.authorRole);
        return (
          <li key={m.id} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className={`border-b border-hair px-0 py-4 ${staff && !m.internal ? "m-surface px-4" : ""} ${system ? "text-muted" : ""}`}>
            <p className="t-label flex flex-wrap items-center gap-x-3 gap-y-1">
              {m.internal && <span className="pill pill--bad">Internal note</span>}
              <span className={system ? "" : "text-[14px]"}>{who(m)}</span>
              <time className="font-normal text-faint">{m.createdAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</time>
            </p>
            <p className="mt-2 max-w-[68ch] whitespace-pre-line text-[15px] leading-relaxed">{m.body}</p>
          </li>
        );
      })}
    </ol>
  );
}
