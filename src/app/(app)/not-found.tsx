import Link from "next/link";
import { PageHead } from "@/components/ui/page";

export const metadata = { title: "Not found" };

export default function AppNotFound() {
  return (
    <PageHead title="We couldn't find that" eyebrow="Error 404" sub="The record may have been removed, or the link may be wrong. Press Ctrl K to search for a page.">
      <Link href="/dashboard" className="btn btn-primary">Go to dashboard</Link>
      <Link href="/support" className="btn btn-ghost">Contact support</Link>
    </PageHead>
  );
}
