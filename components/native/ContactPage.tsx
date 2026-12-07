import type { Route, SiteConfig, PageContent, PageSection } from "@/lib/content";
import { contentFromRoute, resolveHref } from "@/lib/content";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { loadPageContent } from "@/lib/content-loader";
import ContactForm from "@/components/site/ContactForm";
import { Rich, SectionList, SectionFaq } from "@/components/site/Prose";

// The contact page's job: a genuine way to reach us where the eye lands. The
// form sits directly under the headline; the sections around it answer when to
// write and what to include.
export default async function ContactPage({ route, config, pathname }: { route: Route; config: SiteConfig; pathname?: string }) {
  const content: PageContent = (await loadPageContent(route.contentKey)) ?? contentFromRoute(route);
  return (
    <>
      <SiteHeader config={config} pathname={pathname} />
      <main id="main">
        <article>
          <div className="hero hero-slim">
          <div className="ss-container hero-contact-grid">
            <div>
              <h1>{content.h1}</h1>
              <p className="hero-lede">
                <Rich text={content.heroText} />
              </p>
              <div className="hero-ctas">
                {content.ctas.map((cta) => (
                  <a key={cta.label} href={resolveHref(cta.href, config.routes)} className={cta.primary ? "btn btn-primary" : "btn btn-ghost"}>
                    {cta.label}
                  </a>
                ))}
              </div>
            </div>
            <div className="contact-panel">
              <h2>Write to us</h2>
              <ContactForm />
            </div>
          </div>
        </div>
        <SectionList content={content} />
        {content.faq?.length ? (
          <section className="section" aria-label="Common questions">
            <div className="ss-container">
              <h2>Common questions</h2>
              <SectionFaq content={content} />
            </div>
          </section>
        ) : null}
        </article>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
