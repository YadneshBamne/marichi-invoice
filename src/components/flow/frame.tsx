import type { ReactNode } from "react";
import { SiteBar } from "@/components/shell/site-bar";
import { Ledger } from "@/components/ui/ledger";
import { PublicFooter } from "@/components/ui/public";

/**
 * A signed-out page built the way the website is: the top bar, the ledger with its rule, then the footer.
 * `after` sits between the content and the footer, inside the ledger (the black call-to-action band).
 */
export function PublicPage({ role, after, children }: { role?: string; after?: ReactNode; children: ReactNode }) {
  return (
    <div data-role={role} className="flex min-h-dvh flex-col">
      <SiteBar />
      <Ledger className="w-full flex-1">
        <main id="main" className="ledger-in"><div className="page-in">{children}</div></main>
        {after}
        <PublicFooter />
      </Ledger>
    </div>
  );
}
