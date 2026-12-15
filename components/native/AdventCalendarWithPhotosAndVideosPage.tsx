import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { Section } from "@/components/Layout";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

/** The photo-and-video guide: the same family as the virtual and digital
 *  guides — page-head with the h1, lead and calls to action, then every
 *  section of the approved copy in order, built from the layout kit's
 *  Section with an aside beside each prose column (key numbers, the
 *  24-door motif drawn in code, the specs as a table) so no section
 *  leaves the desktop half empty, then the FAQ (top-level in this page's
 *  copy), and a last action back to the maker, the walkthroughs and the
 *  comparison. */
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
            <Section id={s.id} title={s.title} aside={asides[s.id]}>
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

/** What each section already has that belongs beside its prose, drawn only
 *  from the approved copy: the kit's aside fills the desktop half the prose
 *  leaves empty — key numbers, the 24-door motif drawn in code, and the
 *  specs and door states as scannable tables and pills. */
const asides: Record<string, ReactNode> = {
  "door-media": (
    <figure className="key-nums">
      <div><b>4:3</b><small>the flap&rsquo;s crop — keep faces and subjects near the centre</small></div>
      <div><b>Screenshots</b><small>count as photos — a text conversation, a map pin, a ticket scan</small></div>
      <div><b>Signed out</b><small>the one check a video link needs: a private or deleted video makes a silent door</small></div>
    </figure>
  ),
  "twenty-four-day-plan": (
    <figure className="door-flow">
      <div className="door-flow-track" aria-hidden="true">
        <div className="door-flow-mini door-days">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={i === 0 || i === 11 || i === 23 ? "door-open" : undefined} />
          ))}
        </div>
        <div className="door-flow-steps">
          <span>1 Dec: the scene-setter</span>
          <span className="door-flow-arrow">→</span>
          <span>mid-month: your strongest photo or song</span>
          <span className="door-flow-arrow">→</span>
          <span>24 Dec: the message that says the most</span>
        </div>
      </div>
      <figcaption className="quiet">
        Fill in any order — the calendar opens one door a day from December 1st to Christmas Eve, whatever order you filled them.
      </figcaption>
    </figure>
  ),
  "upload-specs": (
    <figure className="ss-figure">
      <div className="ss-scroll">
        <table>
          <thead>
            <tr><th>Door</th><th>What goes behind it</th><th>The limit</th></tr>
          </thead>
          <tbody>
            <tr><td>Photo</td><td>JPG, PNG, WebP or GIF — one per door</td><td>up to 6 MB each</td></tr>
            <tr><td>Video</td><td>a public YouTube link, played behind the door</td><td>any length YouTube itself plays</td></tr>
            <tr><td>Message</td><td>your own text</td><td>as long or as short as the note needs</td></tr>
          </tbody>
        </table>
      </div>
      <figcaption className="quiet">
        Twenty-four doors in a calendar, uploaded straight from your browser — there is no app to install.
      </figcaption>
    </figure>
  ),
  "fill-doors-step-by-step": (
    <figure className="door-flow">
      <div className="door-flow-track" aria-hidden="true">
        <div className="door-flow-steps">
          <span>1 · frame: name, time zone, first day</span>
          <span className="door-flow-arrow">→</span>
          <span>2 · fill any order</span>
          <span className="door-flow-arrow">→</span>
          <span>3 · preview any door</span>
          <span className="door-flow-arrow">→</span>
          <span>4 · save: share + edit links</span>
        </div>
      </div>
      <figcaption className="quiet">
        The whole build happens on one screen — saving hands you the share link and the edit link together.
      </figcaption>
    </figure>
  ),
  "share-link-recipient": (
    <figure className="door-flow">
      <div className="door-flow-track" aria-hidden="true">
        <div className="door-flow-mini door-days">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} className={i < 6 ? "door-open" : undefined} />
          ))}
        </div>
        <div className="door-flow-steps">
          <span>before: the date only</span>
          <span className="door-flow-arrow">→</span>
          <span>on its day: it opens</span>
          <span className="door-flow-arrow">→</span>
          <span>after: still open</span>
        </div>
      </div>
      <figcaption className="quiet">
        One link in any browser: doors stay open once their day has passed, so yesterday&rsquo;s picture can be looked at again this morning.
      </figcaption>
    </figure>
  ),
  "privacy-swap-photo": (
    <figure className="key-nums">
      <div><b>1</b><small>edit link — the only key to the calendar: save it somewhere safe the moment you save</small></div>
      <div><b>Any time</b><small>the edit link reopens the builder, even mid-December</small></div>
      <div><b>Next open</b><small>the recipient sees the current version, never the old one</small></div>
    </figure>
  ),
};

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
