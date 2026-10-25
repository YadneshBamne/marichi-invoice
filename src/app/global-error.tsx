"use client";
import "./globals.css";
import { Logo } from "@/components/ui/icons";
import { Ledger, LedgerRow } from "@/components/ui/ledger";
import { PageHead } from "@/components/ui/page";

// Last-resort boundary: replaces the root layout, so it carries its own <html> and needs no providers (no router, no shell: plain links).
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  return (
    <html lang="en">
      <body>
        <header className="tb"><a href="/" className="tb__logo" aria-label="MarichiInvoice home"><Logo className="h-full w-full" /></a></header>
        <Ledger>
          <main id="main" className="ledger-in">
            <PageHead title="MarichiInvoice is having trouble" eyebrow="Something went wrong" sub="This is a problem on our side and your data is safe. Please try again in a moment.">
              <button onClick={() => retry()} className="btn btn-primary">Try again</button>
              <a href="/" className="m-link">Home</a>
            </PageHead>
            {error.digest && <LedgerRow label="Reference" sub="Quote this to support"><p className="num">{error.digest}</p></LedgerRow>}
          </main>
        </Ledger>
      </body>
    </html>
  );
}
