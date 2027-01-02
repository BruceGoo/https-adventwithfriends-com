import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import AdventBuilder from "@/components/native/advent/AdventBuilder";
import { uiStringsFor } from "@/lib/ui-strings";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

type Item = { title: string; body?: string | null };
type Section = {
  id: string;
  title: string;
  body?: string | null;
  items?: Item[];
};

/** /with-friends/ — the friends variant of the calendar maker, in the same
 *  composition as /advent-calendar-maker/: the builder itself runs at the
 *  top of the page under only the h1 (free, no sign-up — the whole answer
 *  the page sells), with the hero text and the approved calls to action
 *  under the tool. The approved sections follow in their order (worked
 *  example, steps, door contents, unlocking, writing ideas, costs, the
 *  later planning and troubleshooting guides), the questions follow, and
 *  the start-building closing ends the page with a way back to the tool. */
export default function WithFriendsPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor(config.language);
  const sections = content.sections as Section[];
  const closing = sections.find((s) => s.id === "start-building");
  const main = sections.filter((s) => s.id !== "start-building");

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
                    // The page's own tool sits right above: the primary
                    // action returns to it, as on /advent-calendar-maker/.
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

        {main.map((s) => {
          if (s.id === "how-it-works") {
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
                  <Paragraphs text={s.body} leadFirst />
                  <ol className="steps">
                    {(s.items ?? []).map((it) => (
                      <li key={it.title}>
                        <h3>{it.title}</h3>
                        <p className="quiet">
                          <Rich text={it.body ?? ""} />
                        </p>
                      </li>
                    ))}
                  </ol>
                </div>
              </section>
            );
          }
          if (s.items?.length) {
            // Galleries of parallel ideas render as equal-width cards.
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
                  <Paragraphs text={s.body} leadFirst />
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
                </div>
              </section>
            );
          }
          return (
            <section key={s.id} id={s.id} className="section reading">
              <div className="ss-container">
                <h2>{s.title}</h2>
                <Paragraphs text={s.body} leadFirst />
              </div>
            </section>
          );
        })}

        <section id="faq" className="section">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>

        {closing && (
          // Rendered once, at the end, by its stable id: a convinced visitor
          // never ends the page on the questions without a way to the tool.
          <section id={closing.id} className="section closing-section">
            <div className="ss-container">
              <h2>{closing.title}</h2>
              <Paragraphs text={closing.body} />
              <Link href="#tool" className="btn btn-primary">
                {(content.ctas ?? [])[0]?.label ?? "Build your calendar with friends"}
              </Link>
            </div>
          </section>
        )}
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
