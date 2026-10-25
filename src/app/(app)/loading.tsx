import { LedgerRow } from "@/components/ui/ledger";

// Shown instantly while a page's data loads, in the shape of a ledger page (a title, then ruled rows) so nothing jumps when it arrives.
export default function Loading() {
  return (
    <div role="status" aria-label="Loading" data-ledger>
      <div className="ph"><div className="l-b"><div className="skeleton h-14 w-[min(26rem,70%)]" /><div className="skeleton mt-5 h-4 w-72 max-w-full" /></div></div>
      <LedgerRow label={<span className="skeleton block h-6 w-32 max-w-full" />}><div className="stat-grid">{[0, 1, 2, 3].map((n) => <div key={n} className="skeleton h-32" />)}</div></LedgerRow>
      <LedgerRow label={<span className="skeleton block h-6 w-28 max-w-full" />}><div className="skeleton h-64" /></LedgerRow>
    </div>
  );
}
