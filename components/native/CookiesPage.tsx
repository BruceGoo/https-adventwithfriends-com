import Link from "next/link";
import { Rich } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

/** Cookie policy: the same reading column as the other legal pages, the
 *  approved sections in order, then the way back to the maker. */
export default function CookiesPage(props: NativeRouteProps) {
  const { content, config } = props;
  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <div className="legal-col">
              <h1>{content.h1}</h1>
              {content.heroText ? (
                <p className="lead page-lead">
                  <Rich text={content.heroText} />
                </p>
              ) : null}
            </div>
          </div>
        </section>
        {content.sections.map((s) => (
          <section key={s.id} id={s.id} className="section legal-section">
            <div className="ss-container">
              <div className="legal-col">
                <h2>{s.title}</h2>
                {s.body
                  ? s.body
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
              </div>
            </div>
          </section>
        ))}
        <section className="section legal-section">
          <div className="ss-container">
            <div className="legal-col">
              <p className="quiet">
                Ready to make one? <Link href="/#tool">Build your advent calendar</Link>.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
