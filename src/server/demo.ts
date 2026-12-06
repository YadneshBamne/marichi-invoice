/**
 * Demo accounts: one per role, each in its own fully set-up company, reachable with one click from the login page.
 * Off unless NEXT_PUBLIC_DEMO_LOGIN=on, so a real deployment never offers it. The click signs in as a fixed account and skips
 * the password and two-step prompt; that is the whole point of a demo, so switch it off before real customers arrive.
 * Create the accounts with `npm run seed:demo`.
 */
export const DEMO_ROLES = ["seller", "buyer", "financier"] as const;
export type DemoRole = (typeof DEMO_ROLES)[number];

/** Different domains on purpose: a seller's invoice contact may not be at the seller's own company. */
export const DEMO_ACCOUNTS: Record<DemoRole, { email: string; name: string; company: string; label: string }> = {
  seller: { email: "seller@marichi-demo-seller.test", name: "Asha Verma", company: "Asha Traders Pvt Ltd", label: "Seller" },
  buyer: { email: "buyer@marichi-demo-buyer.test", name: "Rohan Mehta", company: "Metro Retail Pvt Ltd", label: "Buyer" },
  financier: { email: "financier@marichi-demo-financier.test", name: "Neha Kapoor", company: "Lakshmi Capital NBFC", label: "Financier" },
};

export const demoEnabled = () => process.env.NEXT_PUBLIC_DEMO_LOGIN === "on";
