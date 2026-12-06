// Creates the three demo companies and their logins (seller, buyer, financier), fully set up, with a few sample invoices.
// Safe to run twice: it stops if the demo seller already exists.
// usage: npm run seed:demo   (uses DATABASE_URL from .env; point it at production to seed production)
import { eq } from "drizzle-orm";

// Demo data must never reach real providers: no emails, SMS, screening or e-sign calls from this script.
for (const k of ["RESEND_API_KEY", "MSG91_AUTH_KEY", "WHATSAPP_ACCESS_TOKEN", "VAPID_PRIVATE_KEY", "AML_PROVIDER", "CASHFREE_VERIFY_CLIENT_ID", "DIGIO_CLIENT_ID", "ZOHO_SIGN_REFRESH_TOKEN"]) delete process.env[k];
process.env.INTEGRATIONS_MODE = "mock";

const SAMPLE: Record<string, { sellerTax: string; sellerReg: string; buyerTax: string; buyerReg: string; bankCode: string; account: string }> = {
  IN: { sellerTax: "ASHAT1234A", sellerReg: "27ASHAT1234A1Z5", buyerTax: "METRO5678R", buyerReg: "29METRO5678R1Z2", bankCode: "HDFC0001234", account: "123456789012" },
  ZM: { sellerTax: "1000000103", sellerReg: "1000000103", buyerTax: "2000000104", buyerReg: "2000000104", bankCode: "040001", account: "123456789012" },
};
const STAFF = "00000000-0000-0000-0000-0000000000a1";
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

async function main() {
  const { db, pool } = await import("../src/server/db/client");
  const { auth } = await import("../src/server/auth");
  const { users, businesses, memberships, financierMandates, financierProfiles, financierBuyerLimits, invoices } = await import("../src/server/db/schema");
  const { DEMO_ACCOUNTS } = await import("../src/server/demo");
  const { market } = await import("../src/lib/countries");
  const { APPS } = await import("../src/lib/apps");
  const { mock } = await import("../src/server/integrations/mock");
  const { submitKyb, submitLightKyb } = await import("../src/server/kyb/service");
  const { linkBuyer } = await import("../src/server/relationships/service");
  const { createInvoice } = await import("../src/server/invoices/service");
  const { sendForConfirmation } = await import("../src/server/confirmations/service");
  const { recordConsent, underwriteInvoice } = await import("../src/server/underwriting/service");
  const { placeBid, recordFunding } = await import("../src/server/marketplace/service");
  const { PLATFORM_TERMS_VERSION } = await import("../src/server/agreements/templates");
  const { randomBytes } = await import("node:crypto");

  const s = SAMPLE[market().code];
  if (!s) throw new Error(`no demo identifiers for market ${market().code}`);
  const gw = { ...mock, bureau: { pull: async () => ({ score: 780, noHit: false }) } };

  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, DEMO_ACCOUNTS.seller.email));
  if (existing) { console.log("demo accounts already exist, nothing to do"); await pool.end(); return; }

  /** A company, its owner login and a finished setup wizard. The login has a random password nobody knows: the demo buttons sign in without one. */
  async function company(kind: "seller" | "buyer" | "financier", entityType: string) {
    const a = DEMO_ACCOUNTS[kind];
    const [biz] = await db.insert(businesses).values({ legalName: a.company, entityType, kind }).returning();
    const { user } = await auth.api.signUpEmail({ body: { name: a.name, email: a.email, password: randomBytes(24).toString("base64url") } });
    await db.update(users).set({
      role: kind, businessId: biz.id, orgRole: "owner", emailVerified: true, twoFactorEnabled: true, // no second step: the demo buttons skip it
      termsVersion: PLATFORM_TERMS_VERSION, termsAcceptedAt: new Date(),
    }).where(eq(users.id, user.id));
    await db.insert(memberships).values({ userId: user.id, businessId: biz.id, orgRole: "owner" });
    return { biz, user };
  }
  const finish = (businessId: string, kind: "seller" | "buyer" | "financier", extra: { phone: string; city: string; industry: string }) =>
    db.update(businesses).set({ displayName: DEMO_ACCOUNTS[kind].company, ...extra, apps: APPS.filter((a) => a.types.includes(kind) && (!a.markets || a.markets.includes(market().code))).map((a) => a.id), setupCompletedAt: new Date() }).where(eq(businesses.id, businessId));

  const sellerX = { phone: "+91 98200 00001", city: "Mumbai", industry: "Textiles" };
  const buyerX = { phone: "+91 98200 00002", city: "Bengaluru", industry: "Retail" };
  const finX = { phone: "+91 98200 00003", city: "Mumbai", industry: "Financial services" };

  // Seller: verified company, bank account, consent, buyer linked.
  const seller = await company("seller", "pvt_ltd");
  await submitKyb(db, { businessId: seller.biz.id, pan: s.sellerTax, gstin: s.sellerReg, ubos: [{ name: DEMO_ACCOUNTS.seller.name, shareholdingBps: 10000 }], bank: { accountNumber: s.account, ifsc: s.bankCode, holderName: DEMO_ACCOUNTS.seller.company } }, gw);
  await recordConsent(db, { businessId: seller.biz.id, userId: seller.user.id, text: "Demo account: consent to credit checks on this company." });
  await finish(seller.biz.id, "seller", sellerX);

  // Buyer: verified (light), linked to the seller, with its own login as the invoice contact.
  const buyer = await company("buyer", "pvt_ltd");
  await submitLightKyb(db, { businessId: buyer.biz.id, gstin: s.buyerReg, pan: s.buyerTax });
  await recordConsent(db, { businessId: buyer.biz.id, userId: buyer.user.id, text: "Demo account: consent to credit checks on this company." });
  await finish(buyer.biz.id, "buyer", buyerX);
  await linkBuyer(db, { sellerId: seller.biz.id, buyerGstin: s.buyerReg, buyerEmail: DEMO_ACCOUNTS.buyer.email, creditTermsDays: 60 }, gw);

  // Financier: approved licence, open mandate, a limit on the buyer, and funds to bid with.
  const fin = await company("financier", "nbfc");
  await db.update(businesses).set({ kybStatus: "approved", kybApprovedAt: new Date() }).where(eq(businesses.id, fin.biz.id));
  await db.insert(financierProfiles).values({
    businessId: fin.biz.id, institutionType: market().code === "IN" ? "nbfc_factor" : "nbfi", countries: [market().code], regulator: market().regulator,
    licenceType: market().code === "IN" ? "NBFC-Factor" : "Financial institution licence", licenceNumber: "DEMO-0001", licenceValidUntil: "2035-12-31",
    settlementAccount: s.account, settlementIfsc: s.bankCode, settlementName: DEMO_ACCOUNTS.financier.company, settlementVerified: true, status: "approved",
  });
  await db.insert(financierMandates).values({ businessId: fin.biz.id, minGrade: "E", maxTicket: null });
  await db.insert(financierBuyerLimits).values({ financierId: fin.biz.id, buyerId: buyer.biz.id, limit: 50_00_00_000_00n });
  await recordFunding(db, { financierId: fin.biz.id, amount: 25_00_00_000_00n, ref: "demo-seed", staffId: STAFF, staffRole: "ops" });
  await finish(fin.biz.id, "financier", finX);

  // Sample invoices: three approved and open for bids (the financier has bid on the first), one waiting for the buyer to confirm.
  const mk = async (n: number, amount: bigint, dueIn: number) => (await createInvoice(db, {
    sellerId: seller.biz.id, buyerId: buyer.biz.id, invoiceNumber: `DEMO-${String(n).padStart(3, "0")}`, invoiceDate: day(-10), dueDate: day(dueIn),
    amount, contentHash: `demo-seed-${n}`, irn: `IRN-DEMO-${n}`,
  }, gw)).id;
  const open: string[] = [];
  for (const [n, amt, due] of [[1, 8_50_000_00n, 50], [2, 12_00_000_00n, 65], [3, 6_25_000_00n, 40]] as const) {
    const id = await mk(n, amt, due);
    await db.update(invoices).set({ status: "eligible" }).where(eq(invoices.id, id));
    await underwriteInvoice(db, id, gw);
    open.push(id);
  }
  const waiting = await mk(4, 9_75_000_00n, 55);
  await sendForConfirmation(db, waiting, gw);
  await placeBid(db, { id: fin.user.id, role: "financier", businessId: fin.biz.id }, { invoiceId: open[0], advanceBps: 8500, discountBps: 1600 }, gw);

  console.log("demo accounts created: seller, buyer and financier");
  await pool.end();
}
main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
