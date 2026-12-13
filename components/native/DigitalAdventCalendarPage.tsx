import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

/** The digital-advent-calendar guide: the same family as the virtual guide
 *  and the comparison page — page-head with the h1, lead and calls to
 *  action, then every section of the approved copy in order (body
 *  paragraphs, card grids), the FAQ (top-level in this page's copy), and a
 *  last action back to the maker, the walkthrough and the comparison. */
export default function DigitalAdventCalendarPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="lead page-lead">
              <Rich text={content.heroText} />
            </p>
            <div className="page-ctas">
              {(content.ctas ?? []).map((cta) =>
                cta.primary ? (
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

        {content.sections.map((s) => (
          <section key={s.id} id={s.id} className="section">
            <div className="ss-container">
              <h2>{s.title}</h2>
              <Paragraphs text={s.body} leadFirst />
              {s.figure === "door-days" ? <DoorDaysFigure /> : null}
              {s.items?.length ? (
                <div className="cards two">
                  {s.items.map((it) => (
                    <div key={it.title} className="card">
                      <h3>{it.title}</h3>
                      <p className="quiet">
                        <Rich text={it.body} />
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ))}

        <section id="faq" className="section">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>

        <section id="where-next" className="section closing-section">
          <div className="ss-container closing-inner">
            <Link href="/#maker" className="linkrow closing-link">
              Build your calendar now →
            </Link>
            <Link href="/virtual-advent-calendar/" className="linkrow closing-link">
              Ready to build? Read the full walkthrough →
            </Link>
            <Link href="/advent-calendar-comparison/" className="linkrow closing-link">
              Compare the five online makers →
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** The 24-door motif drawn in code, mid-December: six doors unlocked, the
 *  rest still shut — the paper countdown moved online, beside the prose. */
function DoorDaysFigure() {
  return (
    <figure className="door-flow">
      <div className="door-flow-track" aria-hidden="true">
        <div className="door-flow-mini door-days">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={i < 6 ? "door-open" : undefined} />
          ))}
        </div>
        <div className="door-flow-steps">
          <span>1 Dec: door 1 unlocks</span>
          <span className="door-flow-arrow">→</span>
          <span>one a day</span>
          <span className="door-flow-arrow">→</span>
          <span>24 Dec: all open</span>
        </div>
      </div>
      <figcaption className="quiet">
        The same grid, six mornings in: doors 1–6 unlocked on the calendar&rsquo;s schedule, the rest still waiting — nothing can be opened early.
      </figcaption>
    </figure>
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
