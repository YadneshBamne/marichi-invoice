import { useId } from "react";

// Hand-rolled SVG/CSS charts: no chart dependency, server-rendered, readable without JS.
// Black first, then greys, red for the one thing to look at. Colours are CSS variables, so they follow the theme.
// Bars grow, rings and lines draw themselves when scrolled into view (see globals.css, Motion).

const C = { ink: "var(--c1)", c2: "var(--c2)", c3: "var(--c3)", c4: "var(--c4)", red: "var(--c5)", faint: "var(--color-faint)", hair: "var(--color-hair)" };
export const palette = [C.ink, C.c2, C.c3, C.c4, C.red];

const vars = (o: Record<string, string | number>) => o as React.CSSProperties;

/** Vertical black bars on a baseline; the highlighted one carries a red marker and its value. A zero value renders as a hatched "nothing yet" bar instead of vanishing. */
export function Bars({ data, format = (n: number) => String(n), height = 190, highlight }: { data: { label: string; value: number }[]; format?: (n: number) => string; height?: number; highlight?: number }) {
  const max = Math.max(...data.map((d) => d.value), 1);
  const top = highlight ?? data.reduce((b, d, i) => (d.value > data[b].value ? i : b), 0);
  return (
    <ul className="bars" data-reveal="bars" style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr))` }}>
      {data.map((d, i) => (
        <li key={d.label + i} className="min-w-0">
          <div className="flex items-end border-b border-ink px-1 sm:px-2" style={{ height }} title={`${d.label}: ${format(d.value)}`}>
            {d.value === 0 ? <div className="hatch w-full" style={{ height: 28 }} /> : (
              <div className="relative w-full" style={{ height: `${Math.max((d.value / max) * 100, 8)}%` }}>
                <div className={`bar h-full ${i === top ? "bar--top" : ""}`} style={vars({ "--i": i })} />
                {i === top && <span className="bar-v t-label absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap">{format(d.value)}</span>}
              </div>
            )}
          </div>
          <p className="t-label mt-2 text-center text-faint">{d.label}</p>
        </li>
      ))}
    </ul>
  );
}

export type Slice = { label: string; value: number; color?: string };
/** A ring cut into slices with a centre read-out and an aligned legend. The ring draws round clockwise when it scrolls into view. */
export function Donut({ slices, center, sub, format = (n: number) => String(n) }: { slices: Slice[]; center: string; sub?: string; format?: (n: number) => string }) {
  const total = slices.reduce((a, s) => a + s.value, 0);
  const r = 62, circ = 2 * Math.PI * r;
  const mask = useId();
  let acc = 0;
  return (
    <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
      <div data-reveal="draw" className="shrink-0">
        <svg viewBox="0 0 160 160" className="h-44 w-44 -rotate-90" role="img" aria-label={`${center} ${sub ?? ""}`}>
          <defs><mask id={mask}><circle cx="80" cy="80" r={r} fill="none" stroke="#fff" strokeWidth="26" pathLength={1} className="draw" strokeDasharray="1" style={vars({ "--off": 0 })} /></mask></defs>
          <circle cx="80" cy="80" r={r} fill="none" stroke={C.hair} strokeWidth="20" />
          <g mask={`url(#${mask})`}>
            {total > 0 && slices.map((s, i) => {
              const len = (s.value / total) * circ;
              const el = <circle key={s.label} cx="80" cy="80" r={r} fill="none" stroke={s.color ?? palette[i % palette.length]} strokeWidth="20" strokeDasharray={`${Math.max(len - 2, 0)} ${circ}`} strokeDashoffset={-acc} />;
              acc += len;
              return el;
            })}
          </g>
          <g transform="rotate(90 80 80)" textAnchor="middle" className="fade-late">
            <text x="80" y="82" fontSize="21" fontWeight="500" letterSpacing="-0.5" fill="var(--color-ink)">{center}</text>
            {sub && <text x="80" y="100" fontSize="10.5" fill="var(--color-muted)">{sub}</text>}
          </g>
        </svg>
      </div>
      <ul className="w-full min-w-0 flex-1 text-[14.5px]">
        {slices.map((s, i) => (
          <li key={s.label} className="flex items-center gap-3 border-t border-hair py-2 first:border-t-0">
            <span className="h-2.5 w-2.5 shrink-0" style={{ background: s.color ?? palette[i % palette.length] }} />
            <span className="text-muted">{s.label}</span>
            <span className="ml-auto font-semibold">{format(s.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tiny trend line for a figure. It wipes in from the left when scrolled into view. */
export function Sparkline({ points, stroke = C.ink }: { points: number[]; stroke?: string }) {
  if (points.length < 2) return null;
  const w = 240, h = 48, max = Math.max(...points), min = Math.min(...points), span = max - min || 1;
  const xy = points.map((p, i) => [(i / (points.length - 1)) * w, h - 6 - ((p - min) / span) * (h - 14)]);
  const line = xy.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  return (
    <svg data-reveal="wipe" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className="mt-3 h-12 w-full" aria-hidden="true">
      <path d={line} fill="none" stroke={stroke} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/** Horizontal black bars with a value and optional conversion note: funnels, exposure by buyer, queues. A row's `tone` is any CSS colour (red for trouble). */
export function HBars({ rows, format = (n: number) => String(n) }: { rows: { label: string; value: number; note?: string; tone?: string }[]; format?: (n: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <ul data-reveal="hbars" className="grid gap-5">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-2 flex items-baseline justify-between gap-3 text-[14.5px]">
            <span className="font-medium">{r.label}</span>
            <span className="text-muted"><b className="text-ink">{format(r.value)}</b>{r.note && <span className="t-label ml-2">{r.note}</span>}</span>
          </div>
          <div className="h-1.5 bg-hair"><div className="hbar h-full" style={{ width: `${(r.value / max) * 100}%`, background: r.tone ?? C.ink, ...vars({ "--i": i }) }} /></div>
        </li>
      ))}
    </ul>
  );
}

/** Line chart: one or two series over shared x labels. The first line draws itself; the last point carries the red marker. */
export function LineChart({ labels, series, format = (n: number) => String(n) }: { labels: string[]; series: { name: string; points: number[]; color?: string; dashed?: boolean }[]; format?: (n: number) => string }) {
  const w = 420, h = 220, pb = 26, pt = 8;
  const max = Math.max(...series.flatMap((s) => s.points), 1);
  const pl = Math.max(48, 16 + 7.5 * Math.max(...[0, 0.5, 1].map((t) => format(max * t).length))); // room for the longest tick label
  const x = (i: number) => pl + (i / Math.max(labels.length - 1, 1)) * (w - pl - 8);
  const y = (v: number) => pt + (1 - v / max) * (h - pt - pb);
  const ticks = [0, 0.5, 1].map((t) => max * t);
  const every = Math.ceil(labels.length / 6);
  const lead = series[0]?.points ?? [];
  return (
    <div data-reveal="draw">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full max-w-2xl" role="img" aria-label="Trend chart">
        {ticks.map((t, ti) => (
          <g key={t}>
            <line x1={pl} x2={w - 8} y1={y(t)} y2={y(t)} stroke={ti === 0 ? "var(--color-ink)" : C.hair} />
            <text x={pl - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="var(--color-faint)">{format(t)}</text>
          </g>
        ))}
        {series.map((s, si) => {
          const d = s.points.map((p, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(p).toFixed(1)}`).join(" ");
          const col = s.color ?? (si === 0 ? C.ink : C.c3);
          return s.dashed
            ? <path key={s.name} d={d} fill="none" stroke={col} strokeWidth="1.6" strokeDasharray="4 5" strokeLinejoin="round" className="fade-late" />
            : <path key={s.name} d={d} fill="none" stroke={col} strokeWidth="2" strokeLinejoin="round" strokeLinecap="square" pathLength={1} strokeDasharray="1" className="draw" style={vars({ "--off": 0 })} />;
        })}
        {lead.length > 0 && <circle cx={x(lead.length - 1)} cy={y(lead[lead.length - 1])} r="4" fill={C.red} className="fade-late" />}
        {labels.map((l, i) => i % every === 0 && <text key={l + i} x={x(i)} y={h - 6} textAnchor="middle" fontSize="12" fill="var(--color-faint)">{l}</text>)}
      </svg>
      <div className="mt-2 flex gap-5 text-[13px] text-muted">
        {series.map((s, i) => <span key={s.name} className="flex items-center gap-2"><span className="h-0.5 w-5" style={{ background: s.color ?? (i === 0 ? C.ink : C.c3), opacity: s.dashed ? 0.7 : 1 }} />{s.name}</span>)}
      </div>
    </div>
  );
}

/** A progress ring: a grey track and a red arc that draws round when scrolled into view. `value` out of `max`; `label` goes in the middle. */
export function Ring({ value, max = 1, size = 56, label }: { value: number; max?: number; size?: number; label?: React.ReactNode }) {
  const part = Math.min(Math.max(value / (max || 1), 0), 1);
  return (
    <span data-reveal="draw" className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="img" aria-label={`${Math.round(part * 100)}%`}>
      <svg viewBox="0 0 40 40" className="rg absolute inset-0 h-full w-full" aria-hidden>
        <circle className="rg__track" cx="20" cy="20" r="17" />
        <circle className="rg__arc" cx="20" cy="20" r="17" pathLength={1} style={vars({ "--off": 1 - part })} />
      </svg>
      {label !== undefined && <span className="t-label relative">{label}</span>}
    </span>
  );
}
