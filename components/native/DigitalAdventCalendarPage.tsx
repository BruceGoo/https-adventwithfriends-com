import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { DoorDaysFigure } from "@/components/site/DoorFigures";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

type Item = { title: string; body?: string | null };
type Step = { title: string; body?: string | null };
type Section = {
  id: string;
  title: string;
  body?: string | null;
  items?: Item[];
  steps?: Step[];
};

/** The digital-advent-calendar guide, in the approved composition: a page
 *  head (h1, one call to action), then the approved copy in order — the
 *  main column takes the idea cards and the prose sections, while the
 *  last section (timing the reveal) sits in a sticky aside beside the
 *  door-days figure, so the way into the maker follows the reader. The
 *  FAQ closes the page; no closing band maps the site's other pages. */
export default function DigitalAdventCalendarPage({ content, config }: NativeRouteProps) {
  const sections = content.sections as Section[];
  const aside = sections[sections.length - 1];
  const main = sections.slice(0, -1);

  const renderShape = (s: Section, inAside: boolean) => (
    <>
      <h2>{s.title}</h2>
      <Paragraphs text={s.body} leadFirst={!inAside} />
      {s.steps?.length ? (
        <ol className="step-list">
          {s.steps.map((st) => (
            <li key={st.title}>
              <h3>{st.title}</h3>
              <p className="quiet">{st.body}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {s.items?.length ? (
        <div className="cards">
          {s.items.map((it) => (
            <div key={it.title} className="card">
              <h3>{it.title}</h3>
              <p className="quiet">
                <Rich text={it.body ?? ""} />
              </p>
            </div>
          ))}
        </div>
      ) : null}
    </>
  );

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <div className="page-ctas">
              {(content.ctas ?? []).map((cta) =>
                (cta as { primary?: boolean }).primary ? (
                  <Link key={cta.href} href={cta.href} className="btn btn-primary">
                    {cta.label}
                  </Link>
                ) : (
                  <Link key={cta.href} href={cta.href} className="link-quiet">
                    {cta.label}
                  </Link>
                ),
              )}
            </div>
            {content.toolHandoff ? (
              <p className="quiet tool-handoff">
                <Rich text={content.toolHandoff} />
              </p>
            ) : null}
          </div>
        </section>

        <div className="ss-container">
          <div className="guide-grid">
            <div className="guide-main">
              {main.map((s) => (
                <section key={s.id} id={s.id}>
                  {renderShape(s, false)}
                </section>
              ))}
            </div>
            <aside className="guide-aside">
              <DoorDaysFigure />
              <section id={aside.id}>{renderShape(aside, true)}</section>
            </aside>
          </div>
        </div>

        <section className="section" id="faq">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** The approved copy sometimes carries more than one paragraph in a body,
 *  separated by a blank line; render each as its own paragraph, words as
 *  they are written. */
function Paragraphs({ text, leadFirst }: { text?: string | null; leadFirst?: boolean }) {
  if (!text) return null;
  const paragraphs = text.split("\n\n").filter((p) => p.trim().length > 0);
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i} className={leadFirst && i === 0 ? "quiet section-lead" : "quiet"}>
          <Rich text={p} />
        </p>
      ))}
    </>
  );
}
