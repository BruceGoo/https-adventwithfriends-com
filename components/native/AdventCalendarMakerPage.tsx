import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import AdventBuilder from "@/components/native/advent/AdventBuilder";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import type { NativeRouteProps } from "@/components/native/registry";

/** /advent-calendar-maker/ — the maker itself runs on this page, free and
 *  without sign-up: the same AdventBuilder the home carries, under only the
 *  h1, with the approved intro and the two quiet calls to action under the
 *  tool. The approved sections follow in their order (steps, prose, cards,
 *  questions), and the closing that returns to the tool ends the page. */
export default function AdventCalendarMakerPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const closing = content.sections.find((s) => s.id === "closing");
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
          // The closing returns to the tool and renders after the questions,
          // so the page never ends on the FAQ without a way back.
          if (s.id === "closing") return null;
          if (s.id === "how-it-works") {
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
                  <p className="quiet section-lead">
                    <Rich text={s.body} />
                  </p>
                  <ol className="steps">
                    {(s.steps ?? []).map((st) => (
                      <li key={st.title}>
                        <h3>{st.title}</h3>
                        <p className="quiet">
                          <Rich text={st.body} />
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            );
          }
          if (s.id === "who-it-for") {
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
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
          return (
            <section key={s.id} id={s.id} className="section reading">
              <div className="ss-container">
                <h2>{s.title}</h2>
                <p className="quiet">
                  <Rich text={s.body} />
                </p>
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

        {closing && (
          <section id="closing" className="section closing-section">
            <div className="ss-container">
              <h2>{closing.title}</h2>
              <p className="quiet">
                <Rich text={closing.body} />
              </p>
              <Link href="#tool" className="btn btn-primary">
                {(content.ctas ?? [])[0]?.label ?? "Build my calendar"}
              </Link>
            </div>
          </section>
        )}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
