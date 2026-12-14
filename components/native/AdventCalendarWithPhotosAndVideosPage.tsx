import { Fragment } from "react";
import Link from "next/link";
import { Section } from "@/components/Layout";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

/** The photo-and-video guide: the same family as the virtual and digital
 *  guides — page-head with the h1, lead and calls to action, then every
 *  section of the approved copy in order, built from the layout kit's
 *  reading Section so the prose keeps its 80ch measure and the page's
 *  "On this page" rail fills the desktop half beside it, then the FAQ
 *  (top-level in this page's copy), and a last action back to the maker,
 *  the walkthroughs and the comparison. */
export default function AdventCalendarWithPhotosAndVideosPage({ content, config }: NativeRouteProps) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        {/* On the kit's lines, like the reading sections below: their shared
           left edge is the section's, not the centred container's, so the
           headline does not start a column further in than the page's blocks. */}
        <section className="section page-head ss-lines">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="lead page-lead">
              <Rich text={content.heroText} />
            </p>
            <div className="page-ctas">
              {(content.ctas ?? []).map((cta) =>
                cta.primary ? (
                  <Link key={cta.href} href={cta.href} className="btn btn-primary">
                    {cta.label}
                  </Link>
                ) : (
                  <Link key={cta.href} href={cta.href} className="link-quiet">
                    {cta.label}
                  </Link>
                ),
              )}
            </div>
          </div>
        </section>

        {content.sections.map((s) => (
          <Fragment key={s.id}>
            {(s.anchors ?? []).map((a) => (
              <div key={a} id={a} aria-hidden="true" />
            ))}
            <Section id={s.id} title={s.title}>
              {paragraphs(s.body, true)}
            </Section>
          </Fragment>
        ))}

        <section id="faq" className="section">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>

        <section id="when-to-pay" className="section closing-section">
          <div className="ss-container closing-inner">
            {content.closing?.title ? <h2>{content.closing.title}</h2> : null}
            {content.closing?.text ? (
              <p className="quiet closing-text">
                <Rich text={content.closing.text} />
              </p>
            ) : null}
            <Link href="/#maker" className="linkrow closing-link">
              Build your calendar now →
            </Link>
            <Link href="/virtual-advent-calendar/" className="linkrow closing-link">
              Ready to build? Read the full walkthrough →
            </Link>
            <Link href="/digital-advent-calendar/" className="linkrow closing-link">
              New to the idea? What a digital advent calendar is →
            </Link>
            <Link href="/advent-calendar-comparison/" className="linkrow closing-link">
              Compare the five online makers →
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** The approved copy sometimes carries more than one paragraph in a body,
 *  separated by a blank line; each becomes its own paragraph, words as
 *  they are written, so the kit's Section reads them in its column. */
function paragraphs(text: string | null | undefined, leadFirst?: boolean) {
  if (!text) return null;
  return text
    .split("\n\n")
    .filter((p) => p.trim().length > 0)
    .map((p, i) => (
      <p key={i} className={leadFirst && i === 0 ? "quiet section-lead" : "quiet"}>
        <Rich text={p} />
      </p>
    ));
}
