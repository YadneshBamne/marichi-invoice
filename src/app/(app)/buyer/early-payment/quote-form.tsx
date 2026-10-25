"use client";
import { useState } from "react";
import { quoteEarly } from "@/server/earlypay/quote";
import { formatMoney } from "@/lib/money";

/** Live preview of an early-payment proposal. The maths is the same function the server uses to price it. */
export function QuoteForm({ amount, days, minBps, maxBps, feeBps, action, invoiceId, cta = "Send to supplier" }: {
  cta?: string; amount: string; days: number; minBps: number; maxBps: number; feeBps: number; action: (fd: FormData) => void | Promise<void>; invoiceId: string;
}) {
  const [pct, setPct] = useState(12);
  const [treasury, setTreasury] = useState(7);
  const bps = Math.round(pct * 100);
  const ok = bps >= minBps && bps <= maxBps;
  const q = ok ? quoteEarly(BigInt(amount), days, bps, feeBps) : null;
  // What the buyer earns on the cash it pays today, annualised.
  const buyerApr = q && q.net > 0n ? Number((q.discount * 10_000n * 365n) / (q.net * BigInt(days))) / 100 : 0;
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="invoiceId" value={invoiceId} />
      <label className="t-label block">Discount you ask for (% a year, {minBps / 100} to {maxBps / 100})
        <input name="discountPct" type="number" step="0.01" min={minBps / 100} max={maxBps / 100} value={pct} onChange={(e) => setPct(Number(e.target.value))} required className="field font-normal" /></label>
      <label className="t-label block">Your treasury rate (% a year, for comparison only)
        <input type="number" step="0.01" value={treasury} onChange={(e) => setTreasury(Number(e.target.value))} className="field font-normal" /></label>
      {q ? (
        <dl className="m-surface grid grid-cols-[1fr_auto] gap-x-4 gap-y-2 p-4 text-[13.5px]">
          <dt className="text-muted">You pay today</dt><dd className="text-right font-semibold">{formatMoney(q.net)}</dd>
          <dt className="text-muted">You save</dt><dd className="text-right">{formatMoney(q.discount)}</dd>
          <dt className="text-muted">Your annualised return</dt><dd className="text-right">{buyerApr.toFixed(2)}%</dd>
          <dt className="text-muted">Against treasury rate</dt><dd className={`text-right font-semibold ${buyerApr >= treasury ? "" : "text-r-600"}`}>{buyerApr >= treasury ? "+" : ""}{(buyerApr - treasury).toFixed(2)} points</dd>
          <dt className="text-muted">Supplier&apos;s all-in cost</dt><dd className="text-right">{(q.sellerCostBps / 100).toFixed(2)}% a year</dd>
        </dl>
      ) : <p className="text-[13px] text-r-600">Enter a rate between {minBps / 100}% and {maxBps / 100}%.</p>}
      <button className="btn btn-primary btn-sm w-full" disabled={!ok}>{cta}</button>
    </form>
  );
}
