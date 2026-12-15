import Link from "next/link";
import { Rich, SectionFaq, SectionTable } from "@/components/site/Prose";
import { MakerDoorsFigure } from "@/components/site/DoorFigures";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import DoorCalendarDemo from "@/components/site/DoorDemo";
import type { NativeRouteProps } from "@/components/native/registry";

/** The advent-calendar-maker page: the same family as the virtual and
 *  digital guides — page-head with the h1, lead and calls to action, then
 *  every section of the approved copy in order (body paragraphs, card
 *  grids, the live recipient demo in the proof section), the FAQ
 *  (top-level in this page's copy), and a last action back to the maker
 *  and the guides. It is content, not a new tool: the example calendar is
 *  the site's own DoorCalendarDemo. */
export default function AdventCalendarMakerPage({ content, config }: NativeRouteProps) {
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
          <section
            key={s.id}
            id={s.id}
            className={s.items?.length || s.id === "proof" ? "section" : "section reading"}
          >
            <div className="ss-container">
              <h2>{s.title}</h2>
              <Paragraphs text={s.body} leadFirst />
              {s.id === "what-a-maker-does" ? <MakerDoorsFigure /> : null}
              {s.table ? <SectionTable section={s} /> : null}
              {s.id === "proof" ? <DoorCalendarDemo /> : null}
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

        <section id="where-next" className="section closing-section">
          <div className="ss-container closing-inner">
            <h2>Where next</h2>
            <Link href="/#maker" className="linkrow closing-link">
              Build your calendar now →
            </Link>
            <Link href="/digital-advent-calendar/" className="linkrow closing-link">
              New to the idea? What a digital advent calendar is →
            </Link>
            <Link href="/advent-calendar-with-photos-and-videos/" className="linkrow closing-link">
              Going heavy on media? The photos and videos guide →
            </Link>
            <Link href="/advent-calendar-comparison/" className="linkrow closing-link">
              Compare the five online makers →
            </Link>
          </div>
        </section>

        <section id="faq" className="section">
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
