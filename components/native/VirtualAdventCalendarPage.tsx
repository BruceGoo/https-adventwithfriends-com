import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { DoorDaysFigure, MakerDoorsFigure } from "@/components/site/DoorFigures";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

/** The virtual-advent-calendar guide: the same family as the comparison
 *  page — page-head with the h1, lead and calls to action, then every
 *  section of the approved copy in order (body paragraphs, card grids,
 *  the FAQ), and a last action back to the maker and the comparison. */
export default function VirtualAdventCalendarPage({ content, config }: NativeRouteProps) {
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
          </div>
        </section>

        {content.sections.map((s) => (
          // A section whose body is prose only (no cards, not the FAQ)
          // reads at the kit's 80ch column: `.section.reading` in
          // app/globals.css, so no empty half-column sits beside its text.
          <section
            key={s.id}
            id={s.id}
            className={s.items?.length || s.id === "faq" ? "section" : "section reading"}
          >
            <div className="ss-container">
              <h2>{s.title}</h2>
              <Paragraphs text={s.body} leadFirst />
              {s.figure === "maker-doors" ? <MakerDoorsFigure /> : null}
              {s.figure === "door-days" ? <DoorDaysFigure /> : null}
              {s.id === "faq" ? <SectionFaq content={content} /> : null}
              {s.items?.length ? (
                <div className="cards two">
                  {s.items.map((it) => (
                    <div key={it.title} className="card">
                      <h3>{it.title}</h3>
                      <p className="quiet">
                        <Rich text={it.body} />
                      </p>
                      {it.points?.length ? (
                        <ul className="card-points quiet">
                          {it.points.map((p) => (
                            <li key={p}>{p}</li>
                          ))}
                        </ul>
                      ) : null}
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        ))}

        <section className="section closing-section">
          <div className="ss-container closing-inner">
            <Link href="/#maker" className="linkrow closing-link">
              Build your calendar now →
            </Link>
            <Link href="/advent-calendar-comparison/" className="linkrow closing-link">
              Compare the five online makers →
            </Link>
            <Link href="/digital-advent-calendar/" className="linkrow closing-link">
              Just exploring the idea? What a digital advent calendar is →
            </Link>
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
