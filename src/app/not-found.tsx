import Link from "next/link";
import { PublicPage } from "@/components/flow/frame";
import { PageHead } from "@/components/ui/page";

export const metadata = { title: "Page not found" };

// Unmatched URLs land here, outside the signed-in shell, so it works for visitors and signed-in users alike.
export default function NotFound() {
  return (
    <PublicPage>
      <PageHead title="This page doesn't exist" eyebrow="Error 404" sub="The address may be mistyped, or the page may have moved. These will get you back on track.">
        <Link href="/dashboard" className="btn btn-primary">Go to my dashboard</Link>
        <Link href="/" className="btn btn-ghost">Home</Link>
        <Link href="/grievance" className="m-link">Contact us</Link>
      </PageHead>
    </PublicPage>
  );
}
