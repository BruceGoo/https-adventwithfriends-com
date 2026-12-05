import type { Route, SiteConfig, PageContent } from "@/lib/content";
import { contentFromRoute, resolveHref } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { loadPageContent } from "@/lib/content-loader";
import { Rich, SectionList, SectionFaq } from "@/components/site/Prose";

// The legal pages (privacy, terms, refund) are plain reading pages: the
// document, its sections in the approved order, a short lead, the FAQ the copy
// carries, and the CTAs rendered once at the end of the document body.
export default async function LegalPage({ route, config, pathname }: { route: Route; config: SiteConfig; pathname?: string }) {
  const content: PageContent = (await loadPageContent(route.contentKey)) ?? contentFromRoute(route);
  return (
    <>
      <SiteHeader config={config} pathname={pathname} />
      <main id="main">
        <article>
          <div className="hero hero-slim">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="hero-lede">
              <Rich text={content.heroText} />
            </p>
          </div>
        </div>
        <SectionList content={content} />
        {content.faq?.length ? (
          <section className="section" aria-label="Questions">
            <div className="ss-container">
              <h2>Questions</h2>
              <SectionFaq content={content} />
            </div>
          </section>
        ) : null}
        {content.ctas.length ? (
          <section className="section" aria-label="Related actions">
            <div className="ss-container">
              <div className="closing-panel">
                <div className="hero-ctas">
                  {content.ctas.map((cta) => (
                    <a key={cta.label} href={resolveHref(cta.href, config.routes)} className={cta.primary ? "btn btn-primary" : "btn btn-ghost"}>
                      {cta.label}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
