import { PageHead } from "@/components/ui/page";
import { requireUser } from "@/server/rbac";
import { SettingsTabs } from "./tabs";

// A fragment on purpose: the head, the tab row and the ledger rows must all be direct children of the page container (see template.tsx).
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  const u = await requireUser();
  const integrations = u.apps.has("integrations");
  return (
    <>
      <PageHead title="Settings" sub="Your profile, organisation, security and notifications." />
      <SettingsTabs integrations={integrations} />
      {children}
    </>
  );
}
