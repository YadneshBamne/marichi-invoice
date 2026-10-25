import Link from "next/link";
import { requireUser } from "@/server/rbac";
import { PageHead } from "@/components/ui/page";
import { ROLE_META } from "@/components/shell/nav";

export const metadata = { title: "Access restricted" };

export default async function Forbidden() {
  const u = await requireUser();
  const meta = ROLE_META[u.role] ?? ROLE_META.seller;
  return (
    <PageHead title="You don't have access to this page" eyebrow="Error 403"
      sub={<>Your account is set up as <b>{meta.label.toLowerCase()}</b>, and this area is for a different role. If you think this is a mistake, contact your administrator.</>}>
      <Link href={meta.home} className="btn btn-primary">Back to {u.role === "admin" || u.role === "ops" || u.role === "compliance" ? "console" : "dashboard"}</Link>
      <Link href="/grievance" className="btn btn-ghost">Contact us</Link>
    </PageHead>
  );
}
