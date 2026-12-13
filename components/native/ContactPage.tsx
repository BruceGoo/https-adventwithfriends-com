import Link from "next/link";
import { Rich } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import ContactForm from "@/components/site/ContactForm";

import type { NativeRouteProps } from "@/components/native/registry";

/** Contact: the form is the page — it sits where the eye lands, under the
 *  one line that says who reads it. The two lists (what to write about,
 *  what we cannot help with) sit beside it so a visitor knows before they
 *  type. */
export default function ContactPage({ content, config }: NativeRouteProps) {
  const about = content.sections.find((s) => s.id === "what-to-write-about");
  const not = content.sections.find((s) => s.id === "what-we-cannot-help-with");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="lead page-lead"><Rich text={content.heroText} /></p>
          </div>
        </section>

        <section id="write" className="section">
          <div className="ss-container">
            <div className="contact-grid">
              <div className="contact-panel">
                <ContactForm />
              </div>
              <div className="contact-lists">
                {about ? (
                  <div id={about.id}>
                    <h2>{about.title}</h2>
                    <p className="quiet">{about.body}</p>
                    <ul className="contact-points">
                      {(about.items ?? []).map((it) => (
                        <li key={it.title} className="contact-point">
                          <h3>{it.title}</h3>
                          <p className="quiet">{it.body}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                {not ? (
                  <div id={not.id}>
                    <h2>{not.title}</h2>
                    <p className="quiet">{not.body}</p>
                    <ul className="contact-points">
                      {(not.items ?? []).map((it) => (
                        <li key={it.title} className="contact-point">
                          <h3>{it.title}</h3>
                          <p className="quiet">{it.body}</p>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
                <p className="quiet closing-echo">
                  Lost the edit link? The <Link href="/#maker">home page maker</Link> explains how it is kept on your own
                  device first.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
