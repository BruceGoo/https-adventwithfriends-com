import Link from "next/link";
import { Rich } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";
import type { PageContent } from "@/lib/content";

/** The legal pages: a reading column, one section at a time, with the
 *  page's own questions after the policy. Shared reading layout, separate
 *  page components per route. */
function LegalDoc({ content, config, echo }: NativeRouteProps & { echo?: React.ReactNode }) {
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <div className="legal-col">
              <h1>{content.h1}</h1>
              {content.heroText ? <p className="lead page-lead"><Rich text={content.heroText} /></p> : null}
            </div>
          </div>
        </section>
        {content.sections.map((s) => (
          <section key={s.id} id={s.id} className="section legal-section">
            <div className="ss-container">
              <div className="legal-col">
                <h2>{s.title}</h2>
                {s.body
                  ? // Approved copy may carry several paragraphs in one body,
                    // separated by a blank line; render each in turn.
                    s.body
                      .split("\n\n")
                      .filter((p) => p.trim().length > 0)
                      .map((p, i) => (
                        <p key={i}>
                          <Rich text={p} />
                        </p>
                      ))
                  : null}
                {s.table ? (
                  <div className="table-wrap">
                    <table className="ss-table">
                      {s.table.caption ? <caption>{s.table.caption}</caption> : null}
                      <tbody>
                        {s.table.rows.map((row, i) => (
                          <tr key={i}>
                            <th scope="row">{row.cells[0]}</th>
                            {row.cells.slice(1).map((cell, j) => (
                              <td key={j}>{cell}</td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
                {s.items ? (
                  <ul className="legal-points">
                    {s.items.map((it) => (
                      <li key={it.title}>
                        <strong className="legal-point-name">{it.title}</strong>
                        <p className="legal-point-body"><Rich text={it.body} /></p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            </div>
          </section>
        ))}
        {content.faq?.length ? (
          <section className="section legal-section" id="faq">
            <div className="ss-container">
              <div className="legal-col">
                <h2>Questions</h2>
                <div className="faq-list">
                  {content.faq.map((f) => (
                    <details key={f.question}>
                      <summary>{f.question}</summary>
                      <p>
                        <Rich text={f.answer} />
                      </p>
                    </details>
                  ))}
                </div>
              </div>
            </div>
          </section>
        ) : null}
        <section className="section legal-section">
          <div className="ss-container">
            <div className="legal-col">{echo}</div>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

export function PrivacyPage(props: NativeRouteProps) {
  const content = props.content as PageContent;
  return (
    <LegalDoc
      {...props}
      echo={
        <p className="quiet">
          Anything here you want changed or removed? The <Link href="/contact/">contact form</Link> reaches the person who
          runs this site. Then <Link href="/#maker">build your calendar</Link>.
        </p>
      }
    />
  );
}

export function TermsPage(props: NativeRouteProps) {
  return (
    <LegalDoc
      {...props}
      echo={
        <p className="quiet">
          Questions about these terms go through the <Link href="/contact/">contact form</Link>. Ready to make one?{" "}
          <Link href="/#maker">Build your advent calendar</Link>.
        </p>
      }
    />
  );
}

export function RefundPage(props: NativeRouteProps) {
  return (
    <LegalDoc
      {...props}
      echo={
        <p className="quiet">
          To start a calendar first, use the <Link href="/#maker">free maker</Link>.
        </p>
      }
    />
  );
}
