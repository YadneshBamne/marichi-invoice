"use client";
import Link from "next/link";
import { useEffect } from "react";
import { Icon } from "@/components/ui/icons";
import { LedgerRow } from "@/components/ui/ledger";
import { PageHead } from "@/components/ui/page";

// This Next version passes `retry` (not `reset`) to error boundaries.
export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <>
      <PageHead title="We couldn't load this page" eyebrow="Something went wrong" sub="The problem is on our side and your data is safe. Try again, and if it keeps happening, contact support and quote the reference below.">
        <button onClick={() => retry()} className="btn btn-primary"><Icon name="refresh" className="h-4 w-4" />Try again</button>
        <Link href="/dashboard" className="btn btn-ghost">Go to dashboard</Link>
      </PageHead>
      {error.digest && <LedgerRow label="Reference" sub="Quote this to support"><p className="num">{error.digest}</p></LedgerRow>}
    </>
  );
}
