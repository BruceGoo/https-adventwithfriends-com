import Link from "next/link";
import type { Route, SiteConfig, PageContent } from "@/lib/content";
import { contentFromRoute, resolveHref } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { loadPageContent } from "@/lib/content-loader";
import AdventBuilder from "@/components/native/advent/AdventBuilder";
import ContactForm from "@/components/site/ContactForm";
import { Rich, SectionList, SectionBody, SectionFaq } from "@/components/site/Prose";
import { RecipientCalendarFigure } from "@/components/site/Figures";
import { uiStringsFor } from "@/lib/ui-strings";
import type { PageSection } from "@/lib/content";

function IdeaGrid({ items }: { items: NonNullable<PageSection["items"]> }) {
  return (
    <div className="card-grid">
      {items.map((item) => (
        <div key={item.title} className="card">
          <h3>{item.title}</h3>
          <p>
            <Rich text={item.body} />
          </p>
        </div>
      ))}
    </div>
  );
}

function homeExtra(section: PageSection) {
  if (section.id === "for-the-recipient") {
    return (
      <div className="ss-container">
        <h2>{section.title}</h2>
        <SectionBody section={section} />
        <figure className="door-figure">
          <RecipientCalendarFigure />
          <figcaption className="quiet">
            The recipient's calendar: doors open one a day in their time zone — a photo, a note or a video behind each.
          </figcaption>
        </figure>
        {section.items ? <IdeaGrid items={section.items} /> : null}
      </div>
    );
  }
  if (section.id === "calendar-ideas") {
    return (
      <div className="ss-container">
        <h2>{section.title}</h2>
        <SectionBody section={section} />
        <figure className="door-figure">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-candle-window.png"
            alt="A lit candle on a windowsill at dusk — the kind of small daily ritual a December calendar marks."
            width={1024}
            height={768}
            loading="lazy"
          />
          <figcaption className="quiet">
            One small light a day: the December ritual your doors hang on.
          </figcaption>
        </figure>
        {section.items ? <IdeaGrid items={section.items} /> : null}
      </div>
    );
  }
  return undefined;
}

export default async function HomePage({ route, config, pathname }: { route: Route; config: SiteConfig; pathname?: string }) {
  const content: PageContent = (await loadPageContent(route.contentKey)) ?? contentFromRoute(route);
  const closing = content.sections[content.sections.length - 1];
  const strings = uiStringsFor("en");

  return (
    <>
      <SiteHeader config={config} pathname={pathname} />
      <main id="main">
        <div className="hero">
          <div className="ss-container home-hero-grid">
            <div className="hero-title">
              <h1>{content.h1}</h1>
              <p className="hero-promise">
                {strings.promiseComplete}
                <br />
                {strings.promiseValid}
              </p>
            </div>
            <div className="hero-tool">
              <AdventBuilder strings={uiStringsFor("en")} />
            </div>
            <p className="hero-lede">
              <Rich text={content.heroText} />
            </p>
            <div className="hero-ctas">
              {content.ctas
                .filter((cta) => !cta.primary)
                .map((cta) => (
                  <a key={cta.label} href={resolveHref(cta.href, config.routes)} className="quiet-link">
                    {cta.label}
                  </a>
                ))}
            </div>
          </div>
        </div>
        <SectionList content={{ ...content, sections: content.sections.slice(0, -1) }} extra={homeExtra} />
        <section className="section" aria-label="Pricing questions">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>
        <section className="section contact-teaser" aria-label="Write to us">
          <div className="ss-container">
            <h2>Questions? Write to us</h2>
            <ContactForm />
          </div>
        </section>
        {closing ? (
          <section className="section" id={closing.id} aria-label={closing.title}>
            <div className="ss-container">
              <div className="prose closing-copy">
                <h2>{closing.title}</h2>
                <p className="quiet">
                  <Rich text={closing.body} />
                </p>
              </div>
              <div className="closing-panel">
                <p className="quiet">{strings.ready}</p>
                <Link href="#builder" className="btn btn-primary">
                  Fill the doors
                </Link>
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
