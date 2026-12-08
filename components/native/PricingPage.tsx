import Link from "next/link";
import { Rich } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

type Item = { title: string; body: string };
type Section = {
  id: string;
  title: string;
  body?: string;
  items?: Item[];
  table?: {
    caption: string;
    columns: string[];
    rows: Array<{ cells: string[] }>;
    lastCheckedAt?: string;
  };
  image?: { src: string; alt: string; credit?: string; sourceUrl?: string };
};

export default function PricingPage({ content, config }: NativeRouteProps) {
  const sections = content.sections as Section[];
  const plans = sections.find((s) => s.id === "plans");
  const planCards = (plans?.items ?? []) as Item[];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="page-hero">
          <div className="ss-container narrow">
            <h1>{content.h1}</h1>
            <p className="lead">
              <Rich text={content.heroText} />
            </p>
          </div>
        </section>

        {sections.map((s) => {
          if (s.id === "plans") {
            return (
              <section key={s.id} id={s.id} className="section">
                <div className="ss-container">
                  <h2>{s.title}</h2>
                  <p className="section-lead quiet"><Rich text={s.body} /></p>
                  <div className="plan-grid">
                    {planCards.map((p, i) => (
                      <div key={p.title} className={i === 1 ? "card plan-card featured" : "card plan-card"}>
                        <h3>{p.title}</h3>
                        <p className="plan-body">
                          <Rich text={p.body} />
                        </p>
                        {i === 0 ? (
                          <Link href="/#maker" className="btn-primary plan-btn">
                            Build a calendar free
                          </Link>
                        ) : (
                          <p className="quiet plan-soon">Classic is coming soon — the calendar you build today keeps working, and there is nothing to buy yet.</p>
                        )}
                      </div>
                    ))}
                  </div>
                  {plans?.table ? (
                    <div className="table-wrap">
                      <table className="ss-table">
                        <caption>{plans.table.caption}</caption>
                        <thead>
                          <tr>
                            <th scope="col" aria-label="Feature" />
                            {plans.table.columns.map((c) => (
                              <th key={c} scope="col">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {plans.table.rows.map((row, i) => (
                            <tr key={i}>
                              <th scope="row">{row.cells[0]}</th>
                              {row.cells.slice(1).map((cell, j) => (
                                <td key={j}>{cell}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {plans.table.lastCheckedAt ? (
                        <p className="quiet table-date">
                          What the tool does today, checked <time dateTime={plans.table.lastCheckedAt}>{plans.table.lastCheckedAt}</time>.
                        </p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </section>
            );
          }
          if (s.id === "faq") {
            return (
              <section key={s.id} id={s.id} className="section faq-section">
                <div className="ss-container narrow">
                  <h2>{s.title}</h2>
                  <p className="section-lead quiet"><Rich text={s.body} /></p>
                  <div className="faq-list">
                    {(content.faq ?? []).map((f) => (
                      <details key={f.question} className="faq">
                        <summary>{f.question}</summary>
                        <p className="quiet">
                          <Rich text={f.answer} />
                        </p>
                      </details>
                    ))}
                  </div>
                  <p className="quiet closing-echo">
                    The whole job finishes on the{" "}
                    <Link href="/#maker">calendar builder</Link> — free, no account.
                  </p>
                </div>
              </section>
            );
          }
          return (
            <section key={s.id} id={s.id} className="section">
              <div className="ss-container">
                <h2>{s.title}</h2>
                <p className="section-lead quiet"><Rich text={s.body} /></p>
                <div className="sec-grid" style={{ gridTemplateColumns: "7fr 5fr" }}>
                  <div className="cards">
                    {(s.items ?? []).map((it) => (
                      <div key={it.title} className="card">
                        <h3>{it.title}</h3>
                        <p className="quiet">{it.body}</p>
                      </div>
                    ))}
                  </div>
                  {s.image ? (
                    <figure className="door-figure">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={s.image.src} alt={s.image.alt} loading="lazy" />
                      {s.image.credit && s.image.sourceUrl ? (
                        <figcaption className="quiet figure-credit">
                          Photo:{" "}
                          <a href={s.image.sourceUrl} target="_blank" rel="noopener noreferrer">
                            {s.image.credit}
                          </a>
                        </figcaption>
                      ) : null}
                    </figure>
                  ) : null}
                </div>
              </div>
            </section>
          );
        })}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
