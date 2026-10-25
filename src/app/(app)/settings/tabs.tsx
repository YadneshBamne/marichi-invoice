"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/settings/profile", label: "Profile" },
  { href: "/settings/organization", label: "Company" },
  { href: "/settings/team", label: "Team" },
  { href: "/settings/security", label: "Security" },
  { href: "/settings/notifications", label: "Notifications" },
  { href: "/settings/privacy", label: "Privacy" },
];

/** The template's hairline tab row: text with an underline that draws in, red under the current section. */
export function SettingsTabs({ integrations = false }: { integrations?: boolean }) {
  const path = usePathname();
  return (
    <nav aria-label="Settings sections" className="tabs mt-10 mb-2">
      {(integrations ? [...TABS.slice(0, 3), { href: "/settings/integrations", label: "Integrations" }, ...TABS.slice(3)] : TABS).map((t) => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}>{t.label}</Link>
      ))}
    </nav>
  );
}
