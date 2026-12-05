import Link from "next/link";
import type { Route, SiteConfig, PageContent, PageSection } from "@/lib/content";
import { contentFromRoute, resolveHref } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { loadPageContent } from "@/lib/content-loader";
import { Rich, SectionList, SectionFaq } from "@/components/site/Prose";
import ContactForm from "@/components/site/ContactForm";
import { uiStringsFor } from "@/lib/ui-strings";


function PlanCards({ section }: { section: PageSection }) {
  const items = section.items ?? [];
  return (
    <div className="plan-grid">
      {items.map((item) => {
        const classic = /classic/i.test(item.title);
        return (
          <div key={item.title} className={classic ? "card plan-card" : "card plan-card plan-featured"}>
            {classic ? null : <p className="plan-badge">Recommended — start here</p>}
            <h3>{item.title}</h3>
            <p>
              <Rich text={item.body} />
            </p>
            {classic ? (
              <div className="plan-cta">
                <p className="quiet plan-terms">Classic is coming soon — it is not on sale yet. The free plan builds a complete calendar today.</p>
              </div>
            ) : (
              <div className="plan-cta">
                <Link href="/#builder" className="btn btn-ghost">
                  Build a free calendar
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function customSection(section: PageSection, content: PageContent) {
  if (section.id === "plans")
    return (
      <div className="ss-container">
        <h2>{section.title}</h2>
        <PlanCards section={section} />
      </div>
    );
  if (section.id === "faq")
    return (
      <div className="ss-container">
        <h2>{section.title}</h2>
        <SectionFaq content={content} />
      </div>
    );
  return undefined;
}

export default async function PricingPage({ route, config, pathname }: { route: Route; config: SiteConfig; pathname?: string }) {
  const content: PageContent = (await loadPageContent(route.contentKey)) ?? contentFromRoute(route);
  const strings = uiStringsFor("en");
  return (
    <>
      <SiteHeader config={config} pathname={pathname} />
      <main id="main">
        <div className="hero hero-slim">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="hero-lede">
              <Rich text={content.heroText} />
            </p>
            <p className="hero-promise">
              {strings.promiseComplete}
              <br />
              {strings.promiseValid}
            </p>
            <div className="hero-ctas">
              {content.ctas.map((cta) => (
                <a
                  key={cta.label}
                  href={resolveHref(cta.href, config.routes)}
                  className={cta.primary ? "btn btn-primary" : "btn btn-ghost"}
                >
                  {cta.label}
                </a>
              ))}
            </div>
          </div>
        </div>
        <SectionList content={content} extra={(s: PageSection) => customSection(s, content)} />
        <section className="section contact-teaser" aria-label="Write to us">
          <div className="ss-container">
            <h2>Questions about plans? Write to us</h2>
            <ContactForm />
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
