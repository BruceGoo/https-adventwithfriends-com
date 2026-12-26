import Link from "next/link";
import { Rich, SectionFaq, SectionTable } from "@/components/site/Prose";
import AdventBuilder from "@/components/native/advent/AdventBuilder";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { NativeRouteProps } from "@/components/native/registry";

/** /advent-calendar-with-photos-and-videos/ — the maker runs here with the
 *  door media in focus: the same AdventBuilder under only the h1, the
 *  approved intro and calls to action under the tool, then what a door
 *  holds, how sharing works (with the evening-phone photograph), door
 *  ideas, the door-size limits table, a closing that returns to the tool,
 *  and the questions. */
export default function AdventCalendarWithPhotosAndVideosPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="stage" id="tool">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <AdventBuilder strings={strings} />
            <div className="hero-intro">
              <p className="quiet">
                <Rich text={content.heroText} />
              </p>
              <div className="page-ctas">
                {(content.ctas ?? []).map((cta) =>
                  cta.primary ? (
                    <Link key={cta.label} href="#tool" className="btn btn-primary">
                      {cta.label}
                    </Link>
                  ) : (
                    <Link key={cta.label} href={cta.href} className="link-quiet">
                      {cta.label}
                    </Link>
                  ),
                )}
              </div>
            </div>
          </div>
        </section>

        {content.sections.map((s) => {
          if (s.id === "door-ideas") {
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
                  <p className="quiet section-lead">
                    <Rich text={s.body} />
                  </p>
                  <div className="cards three">
                    {(s.items ?? []).map((it) => (
                      <div key={it.title} className="card">
                        <h3>{it.title}</h3>
                        <p className="quiet">
                          <Rich text={it.body} />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }
          if (s.id === "plans") {
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
                  <p className="quiet">
                    <Rich text={s.body} />
                  </p>
                  {s.table ? <SectionTable section={s} /> : null}
                </div>
              </section>
            );
          }
          if (s.id === "closing") {
            return (
              <section key={s.id} id={s.id} className="section closing-section">
                <div className="ss-container closing-inner">
                  <h2>{s.title}</h2>
                  <p className="quiet">
                    <Rich text={s.body} />
                  </p>
                  <Link href="#tool" className="btn btn-primary">
                    {(content.ctas ?? [])[0]?.label ?? "Start filling your doors"}
                  </Link>
                </div>
              </section>
            );
          }
          return (
            <section key={s.id} id={s.id} className="section">
              <div className="ss-container">
                <h2>{s.title}</h2>
                <p className={s.id === "what-goes-behind-the-doors" ? "quiet section-lead" : "quiet"}>
                  <Rich text={s.body} />
                </p>
                {s.image ? (
                  <figure className="sec-figure">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.image.src} alt={s.image.alt} loading="lazy" />
                    <figcaption>
                      {s.image.sourceUrl ? (
                        <a href={s.image.sourceUrl}>{s.image.credit}</a>
                      ) : (
                        s.image.credit
                      )}
                    </figcaption>
                  </figure>
                ) : null}
              </div>
            </section>
          );
        })}

        <section id="questions" className="section">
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
