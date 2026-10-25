import Link from "next/link";
import { LedgerRow } from "@/components/ui/ledger";
import { Ring } from "@/components/ui/charts";
import { progress, type Step } from "@/lib/next-steps";

/**
 * Checklist-first: shown above the numbers until every step is done, then it disappears.
 * Drawn as the website's "month" board: a ruler with a red fill and marker that slides to where you are, the steps under it
 * (black once reached, grey ahead), and a button on the one to do next.
 */
export function NextSteps({ steps, title = "Get started" }: { steps: Step[]; title?: string }) {
  const p = progress(steps);
  if (p.complete) return null;
  const n = steps.length;
  // The marker rests on the start of the step you are on, a little in when someone else has to act.
  const to = Math.min((p.done + (steps[p.next]?.waiting ? 0.5 : 0.08)) / n, 1);
  return (
    <LedgerRow
      tour="setup" label={title} sub={`${p.done} of ${p.total} steps done`}
      eyebrow={<Ring value={p.done} max={p.total} size={44} label={`${p.done}/${p.total}`} />}
    >
      <div className="bd" data-reveal="board" style={{ "--to": to, "--n": n } as React.CSSProperties} role="group" aria-label={title}>
        <div className="bd__scale" aria-hidden><span className="bd__fill" /></div>
        <span className="bd__marker" aria-hidden />
        <ol className="bd__tasks">
          {steps.map((s, i) => {
            const current = i === p.next;
            const on = i <= (p.next < 0 ? n : p.next);
            return (
              <li key={s.id} aria-current={current ? "step" : undefined} className={`bd__task ${on ? "on" : ""}`}>
                <p className="t-label bd__day">Step {i + 1}</p>
                <h3 className="t-title">{s.title}</h3>
                <p className="text-[15px]">{s.waiting && current ? s.waiting : s.detail}</p>
                {s.done && <span className="sd sd--done t-label">Done</span>}
                {current && s.waiting && <span className="sd sd--wait t-label">Waiting</span>}
                {current && !s.waiting && <Link href={s.href} className="btn btn-primary btn-sm mt-2 justify-self-start">{s.cta}</Link>}
              </li>
            );
          })}
        </ol>
      </div>
    </LedgerRow>
  );
}
