import type { ReactNode } from "react";

/** Label / value pairs, one per hairline row (name, address; invoice, amount). Always one column, every row ruled. */
export function Facts({ rows }: { rows: [ReactNode, ReactNode][] }) {
  return (
    <dl className="border-t border-hair">
      {rows.map(([k, v], i) => (
        <div key={i} className="grid grid-cols-[minmax(5.5rem,1fr)_minmax(0,2.6fr)] gap-x-4 border-b border-hair py-3.5">
          <dt className="text-muted">{k}</dt>
          <dd className="min-w-0 font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
