// The sidebar is gone: navigation lives in the top bar and the full-screen menu (overlay.tsx, menu.tsx). What other files still need stays here.
export type Workspace = { role: string; orgRole?: string; business: string | null; kyb: string | null; logoUrl?: string | null };

const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Company mark: the uploaded picture, or the initials on a black square. */
export function CompanyMark({ name, logoUrl, className = "h-10 w-10" }: { name: string; logoUrl?: string | null; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return logoUrl ? <img src={logoUrl} alt="" className={`${className} shrink-0 bg-card object-cover`} /> : <span aria-hidden className={`${className} grid shrink-0 place-items-center bg-ink text-sm font-bold text-page`}>{initials(name)}</span>;
}

/** KYB status as a dot and a label: black = verified, ring = in review, red = action needed. */
export const KYB: Record<string, { label: string; dot: "done" | "wait" | "bad" }> = {
  approved: { label: "Verified", dot: "done" },
  under_review: { label: "In review", dot: "wait" },
  submitted: { label: "In review", dot: "wait" },
};
export const kybStatus = (s: string) => KYB[s] ?? { label: "Action needed", dot: "bad" as const };
