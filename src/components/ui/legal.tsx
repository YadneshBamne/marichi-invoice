import { PublicFrame } from "./public";
import { LineReveal, splitTitle } from "./motion";
import { Notice } from "./page";

export type LegalSection = { h: string; p: string[] };

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Structured document page: the contents sit in the left rail beside the text. The banner is deliberate: these texts are drafts until counsel signs them off. */
export function LegalPage({ title, updated, sections }: { title: string; updated: string; sections: LegalSection[] }) {
  const rail = (
    <nav aria-label="Contents" className="hidden md:block">
      <p className="t-label mb-3 text-faint">Contents</p>
      <ol className="grid gap-1.5 text-[14px]">
        {sections.map((s, n) => <li key={s.h}><a href={`#${slug(s.h)}`} className="m-link font-medium">{n + 1}. {s.h}</a></li>)}
      </ol>
    </nav>
  );
  return (
    <PublicFrame doc rail={rail}>
      <Notice tone="warn"><span><b>Draft for legal review.</b> This text is a working draft and is not yet in force.</span></Notice>
      <h1 className="t-display mt-8 mb-0" aria-label={title}><LineReveal indent={false} lines={splitTitle(title, 22)} /></h1>
      <p className="mt-5 text-muted">Last updated {updated}</p>
      <div className="mt-10 space-y-9">
        {sections.map((s, n) => (
          <section key={s.h} id={slug(s.h)} className="scroll-mt-24 border-t border-ink pt-4">
            <h2 className="t-title">{n + 1}. {s.h}</h2>
            {s.p.map((t) => <p key={t} className="mt-3 max-w-[68ch] text-[15.5px] leading-relaxed text-muted">{t}</p>)}
          </section>
        ))}
      </div>
    </PublicFrame>
  );
}
