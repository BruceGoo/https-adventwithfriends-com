// Home: the builder is the page. One compact headline line names it, the
// tool fills the first screen, the one-line intro sits under it, and the
// sections follow the comp's arc — how it works (with the lit-window
// figure), what goes in a door beside the free plan, the idea (parcel
// figure), the questions, then the closing action back to #tool. All words
// come from content/home.json, rendered in its own order.
import Link from "next/link";
import { Rich, SectionBody, SectionFaq } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import AdventBuilder from "@/components/native/advent/AdventBuilder";
import { uiStringsFor } from "@/lib/ui-strings";
import type { NativeRouteProps } from "@/components/native/registry";
import type { PageSection } from "@/lib/content";

/** One figure, exactly as the comp draws it: the picture, then its caption. */
function Figure({ src, alt, caption }: { src: string; alt: string; caption: string }) {
  return (
    <figure>
      <img src={src} alt={alt} loading="lazy" />
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

/** How it works: the four steps left, the lit-window figure right. */
function HowItWorks({ section }: { section: PageSection }) {
  return (
    <div className="sec-grid">
      <div>
        <h2>{section.title}</h2>
        <SectionBody section={section} />
        <ol className="steps">
          {(section.steps ?? []).map((step) => (
            <li key={step.title}>
              <h3>{step.title}</h3>
              <p className="quiet">
                <Rich text={step.body} />
              </p>
            </li>
          ))}
        </ol>
      </div>
      <Figure
        src="/images/hero-candle-window.png"
        alt="A shop window glowing at night, filled with small festive figurines and wreaths"
        caption="Small lit things in a dark window — the feeling every door is for. Photo: Primitive Spaces via Pexels"
      />
    </div>
  );
}

/** What goes in a door (three cards) beside the free plan — the comp's
 *  one row; the free plan keeps its own id inside it. */
function DoorContentsAndFreePlan({ contents, freePlan }: { contents: PageSection; freePlan?: PageSection }) {
  return (
    <div className="sec-grid sec-grid--stack">
      <div>
        <h2>{contents.title}</h2>
        <SectionBody section={contents} />
        <div className="cards one">
          {(contents.items ?? []).map((item) => (
            <div key={item.title} className="card">
              <h3>{item.title}</h3>
              <p className="quiet">
                <Rich text={item.body} />
              </p>
            </div>
          ))}
        </div>
      </div>
      {freePlan ? (
        <div id={freePlan.id}>
          <h2>{freePlan.title}</h2>
          <SectionBody section={freePlan} />
        </div>
      ) : null}
    </div>
  );
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor((config as { language?: string }).language ?? "en");
  const sections = content.sections ?? [];
  const freePlan = sections.find((s) => s.id === "free-plan");
  // free-plan renders beside what-goes-in-a-door, so the plain map skips it.
  const paired = new Set(["free-plan"]);

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="stage" id="tool">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <AdventBuilder strings={strings} />
            <div className="hero-intro">
              <p>
                <Rich text={content.heroText} />
              </p>
              {content.ctas?.length ? (
                <p className="quiet hero-ctas">
                  {content.ctas.map((cta) => (
                    <Link key={cta.href} href={cta.href}>
                      {cta.label}
                    </Link>
                  ))}
                </p>
              ) : null}
            </div>
          </div>
        </section>

        {sections
          .filter((s) => !paired.has(s.id) && s.id !== "closing")
          .map((section) => {
            if (section.id === "how-it-works") {
              return (
                <section key={section.id} id={section.id} className="section">
                  <div className="ss-container">
                    <HowItWorks section={section} />
                  </div>
                </section>
              );
            }
            if (section.id === "what-goes-in-a-door") {
              return (
                <section key={section.id} id={section.id} className="section">
                  <div className="ss-container">
                    <DoorContentsAndFreePlan contents={section} freePlan={freePlan} />
                  </div>
                </section>
              );
            }
            if (section.id === "the-idea") {
              return (
                <section key={section.id} id={section.id} className="section">
                  <div className="ss-container">
                    <div className="sec-grid">
                      <Figure
                        src="/images/parcel-paper-string.png"
                        alt="A parcel wrapped in kraft paper and tied with twine, with a small note"
                        caption="A door a day is a parcel a day, wrapped once in advance. Photo: Flaneur via Pexels"
                      />
                      <div>
                        <h2>{section.title}</h2>
                        <SectionBody section={section} />
                      </div>
                    </div>
                  </div>
                </section>
              );
            }
            return (
              <section key={section.id} id={section.id} className="section">
                <div className="ss-container">
                  <h2>{section.title}</h2>
                  <SectionBody section={section} />
                </div>
              </section>
            );
          })}

        <section id="questions" className="section">
          <div className="ss-container">
            <h2>Questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>

        {(content.sections ?? [])
          .filter((s) => s.id === "closing")
          .map((section) => (
            <section key={section.id} id={section.id} className="section ss-closing">
              <div className="ss-container">
                <h2>{section.title}</h2>
                <SectionBody section={section} />
                <p className="ss-closing-action closing-action">
                  <a href="#tool">Create a 24-door calendar</a>
                </p>
              </div>
            </section>
          ))}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
