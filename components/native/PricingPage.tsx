import Link from "next/link";
import type { Route, SiteConfig, PageContent, PageSection } from "@/lib/content";
import { contentFromRoute, resolveHref } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { loadPageContent } from "@/lib/content-loader";
import { Rich, SectionList, SectionFaq } from "@/components/site/Prose";


function PlanCards({ section }: { section: PageSection }) {
  const items = section.items ?? [];
  return (
    <div className="ss-container">
    <div className="plan-grid">
      {items.map((item) => {
        const classic = /classic/i.test(item.title);
        return (
          <div key={item.title} className={classic ? "card plan-card plan-featured" : "card plan-card"}>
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
    </div>
  );
}

function customSection(section: PageSection) {
  if (section.id === "plans") return <PlanCards section={section} />;
  if (section.id === "faq")
    return (
      <>
        <SectionFaqContent />
      </>
    );
  return undefined;
}

function SectionFaqContent() {
  return null;
}

export default async function PricingPage({ route, config, pathname }: { route: Route; config: SiteConfig; pathname?: string }) {
  const content: PageContent = (await loadPageContent(route.contentKey)) ?? contentFromRoute(route);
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
        <SectionList content={content} extra={customSection} />
        <section className="section" aria-label="Pricing questions">
          <div className="ss-container">
            <h2>Pricing questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
