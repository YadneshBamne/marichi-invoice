import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/ui/icons";
import { PublicPage } from "@/components/flow/frame";
import { LedgerRow } from "@/components/ui/ledger";
import { LineReveal } from "@/components/ui/motion";
import { PageHead } from "@/components/ui/page";
import { market } from "@/lib/countries";

// One front door per side of the platform. Each says what you do, what you need, what it costs or commits you to, and goes straight to
// sign-up for that side. Copy that depends on the country (identifiers, regulator, registry) is read from the country pack.

type Door = { role: "seller" | "buyer" | "financier"; name: string; icon: string; head: string; lead: string; steps: [string, string][]; need: string[]; terms: [string, string][]; cta: string };

const unique = (xs: string[]) => [...new Set(xs)];

function door(role: string): Door | null {
  const m = market();
  const ids = unique([m.ids.kyb.label, m.ids.taxReg.label]).join(" and ");
  if (role === "seller") return {
    role, name: "Sellers", icon: "invoice", head: "Get paid on your invoices without waiting for the due date.",
    lead: "You sell on credit terms. Your buyer confirms the invoice, a licensed financier funds it, and you receive the advance in days. You see the full cost before you accept.",
    steps: [
      ["Verify your business", `One check with your ${ids}, your directors and your settlement bank account.`],
      ["Name your buyers", "Tell us who owes you and who confirms their invoices. They do not need an account to confirm."],
      ["Upload an invoice", `Duplicates and invalid ${m.eInvoice.short.toLowerCase()}s are caught straight away.`],
      ["Compare offers and accept", "Read the Key Facts sheet: advance, fee, all-in yearly cost, and what happens if your buyer pays late."],
      ["Sign and get paid", `You e-sign under ${m.terms.esign}; the advance goes to your verified account. The rest comes to you after your buyer pays.`],
    ],
    need: [`Your ${ids}`, m.ids.companyReg ? `Your ${m.ids.companyReg.label}, if you have one` : "Your company registration", "A director or owner's identity number", "A bank account in the company's name", "Invoices with the buyer's name and tax number on them"],
    terms: [
      ["What it costs", "A processing fee up front and a discount for the days the money is out, both shown before you accept."],
      ["If the buyer does not pay", "Depends on the offer: with recourse you repay the advance; without recourse the financier carries the risk. The offer says which."],
      ["Your data", `Handled under ${m.privacy.law}.`],
    ],
    cta: "Create a seller account",
  };
  if (role === "buyer") return {
    role, name: "Buyers", icon: "building", head: "Confirm in one click. Pay on the original due date.",
    lead: "Your suppliers use MarichiInvoice to be paid early. Your terms do not change: you pay the date you always would, to the account shown on that invoice.",
    steps: [
      ["Your supplier names you", "They give us the email of the person at your company who confirms invoices."],
      ["You get a link", "Open it, enter the one-time code sent to the same address, and see the invoice. No account is needed."],
      ["Confirm, dispute or ask", "Your answer is recorded with the exact wording you agreed to, and a confirmation record is made."],
      ["Pay on the due date", "Pay only into the collection account in the assignment notice. Payments anywhere else do not settle the invoice."],
    ],
    need: ["An email address that belongs to your company, not to the supplier", `Your ${ids}, only if you create an account afterwards`],
    terms: [
      ["What you agree to", "That the invoice is valid and payable on its due date, without set-off, when you confirm it. The wording is shown on the page before you answer."],
      ["Your own account", "Optional. It lets you see everything you owe, set up automatic payment and, if you wish, run a supplier finance programme."],
      ["Your data", `Handled under ${m.privacy.law}.`],
    ],
    cta: "Create a buyer account",
  };
  if (role === "financier") return {
    role, name: "Financiers", icon: "bank", head: "Lend against invoices the buyer has confirmed.",
    lead: `For licensed institutions. You set the mandate, we show you confirmed invoices, you bid. Your money sits in the escrow account and is only moved against signed agreements${m.registry ? ` and, where the law requires it, a filing at ${m.registry.short}` : ""}.`,
    steps: [
      ["Verify your company", "The same company check every business passes."],
      ["Apply with your licence", `Tell us who regulates you (for example ${m.regulator}), your licence and where it applies. Our team checks it before you can bid or hold funds.`],
      ["Set your mandate and limits", "Ticket size, tenor, grade, industries, a cap per seller and a credit limit for each buyer. Standing bids are optional."],
      ["Fund your account", "Transfer to the escrow account and tell operations the bank reference. Your balance shows here."],
      ["Bid, fund, collect", "Bid on deals that fit. The buyer pays into a collection account; principal and your return come back to your account."],
    ],
    need: ["A licence to lend or factor in this country", `A regulator we can verify (${m.regulator} or the one that applies to you)`, "A settlement account in your institution's name", "Someone who can accept the participation terms for the institution"],
    terms: [
      ["What you earn", "The discount you bid, less the platform's share, which is shown to you on every deal."],
      ["Where the risk sits", "Recourse or not is on each offer. Every bid is checked against your mandate and your limit on that buyer."],
      ["Institutions only", "Individuals cannot fund invoices on the platform."],
    ],
    cta: "Apply as a financier",
  };
  return null;
}

export default async function FrontDoor({ params }: { params: Promise<{ role: string }> }) {
  const d = door((await params).role);
  if (!d) notFound();
  const m = market();
  const others = (["seller", "buyer", "financier"] as const).filter((r) => r !== d.role);
  const ctaLines = ["Create your", "account in", "two minutes."];

  // The black band before the footer: the website's closing call to action. Inverts with the theme like the dashboard's hero figure.
  const band = (
    <section aria-labelledby="door-cta" className="m-surface-3 relative z-[1]">
      <div className="py-[clamp(56px,9vw,120px)]">
        <h2 id="door-cta" className="t-display" aria-label="Create your account in two minutes."><LineReveal lines={ctaLines} /></h2>
        <p className="mx-[var(--space-1)] mt-7 max-w-[44ch] opacity-80 md:ml-[calc(var(--rail)+var(--space-4))]" data-reveal="up">It takes about two minutes. You verify your business afterwards.</p>
        <div className="mx-[var(--space-1)] mt-8 flex flex-wrap items-center gap-3 md:ml-[calc(var(--rail)+var(--space-4))]" data-reveal="up" style={{ "--d": 120 } as React.CSSProperties}>
          <Link href={`/signup?as=${d.role}`} className="btn bg-page text-ink before:bg-r-600 hover:text-white">{d.cta}<Icon name="arrow-right" className="h-4 w-4" /></Link>
          <Link href="/login" className="btn text-page before:bg-page hover:text-ink" style={{ boxShadow: "inset 0 0 0 1px var(--color-page)" }}>Log in</Link>
        </div>
      </div>
    </section>
  );

  return (
    <PublicPage role={d.role} after={band}>
      <PageHead title={d.head} eyebrow={`For ${d.name.toLowerCase()} in ${m.name}`} sub={d.lead}>
        <Link href={`/signup?as=${d.role}`} className="btn btn-primary">{d.cta}<Icon name="arrow-right" className="h-4 w-4" /></Link>
        <Link href="/login" className="m-link">Log in</Link>
      </PageHead>

      <LedgerRow label="Have ready" sub="Before you start">
        <ul className="rows max-w-3xl">
          {d.need.map((n, i) => (
            <li key={n} data-reveal="row" style={{ "--i": i } as React.CSSProperties} className="flex items-start gap-3 py-3.5"><Icon name="check" className="mt-1 h-4 w-4 shrink-0" />{n}</li>
          ))}
        </ul>
      </LedgerRow>

      <LedgerRow label="How it works for you" sub={`${d.steps.length} steps`}>
        <ol className="rows">
          {d.steps.map(([t, b], n) => (
            <li key={t} data-reveal="row" style={{ "--i": n } as React.CSSProperties} className="grid gap-x-8 gap-y-1.5 py-6 md:grid-cols-[4.5rem_minmax(0,1fr)_minmax(0,1.4fr)]">
              <span className="t-title text-faint tabular-nums">{String(n + 1).padStart(2, "0")}</span>
              <h3 className="t-title">{t}</h3>
              <p className="text-muted">{b}</p>
            </li>
          ))}
        </ol>
      </LedgerRow>

      <LedgerRow label="The terms" sub="What it costs and commits you to">
        <dl className="rows">
          {d.terms.map(([t, b], n) => (
            <div key={t} data-reveal="row" style={{ "--i": n } as React.CSSProperties} className="grid gap-x-8 gap-y-1.5 border-b border-hair py-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)]">
              <dt className="t-title">{t}</dt>
              <dd className="text-muted">{b}</dd>
            </div>
          ))}
        </dl>
      </LedgerRow>

      <LedgerRow label="Other doors" sub="Other front doors">
        <p>Not a {d.role}? <Link className="m-link" href={`/for/${others[0]}`}>For {others[0]}s</Link> or <Link className="m-link" href={`/for/${others[1]}`}>for {others[1]}s</Link>.</p>
        <p className="mt-3 max-w-[62ch] text-[14px] text-muted">All agreements and clause text are drafts until reviewed by counsel in {m.name}.</p>
      </LedgerRow>
    </PublicPage>
  );
}
