import type { Route, SiteConfig, PageContent } from "@/lib/content";
import { contentFromRoute, resolveHref } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { loadPageContent } from "@/lib/content-loader";
import { Rich, SectionList, SectionFaq } from "@/components/site/Prose";

// The online advent calendar comparison (/advent-calendar-comparison/): the
// approved copy rendered with the site's shared chrome, hero and section
// components, in the same family as the pricing page.
export default async function ComparisonPage({ route, config, pathname }: { route: Route; config: SiteConfig; pathname?: string }) {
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
        <SectionList content={content} />
        <section className="section" id="faq" aria-labelledby="faq-title">
          <div className="ss-container">
            <h2 id="faq-title">Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
