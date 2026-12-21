import Link from "next/link";
import { Rich } from "@/components/site/Prose";
import WeekResults from "@/components/site/WeekResults";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { CheckoutControl } from "@/components/CheckoutControl";

import type { NativeRouteProps } from "@/components/native/registry";

type Item = { title: string; body: string };
type PlanCta = { label: string; href: string };
type Plan = Item & {
  badge?: string;
  featured?: boolean;
  features?: string[];
  cta?: PlanCta;
  ctaNote?: string;
  note?: string;
  terms?: string;
};
type Section = {
  id: string;
  title: string;
  body?: string;
  items?: (Item | Plan)[];
  table?: {
    caption: string;
    columns: string[];
    rows: Array<{ cells: string[] }>;
    lastCheckedAt?: string;
  };
  image?: { src: string; alt: string; credit?: string; sourceUrl?: string };
};

function planNamePrice(title: string): { name: string; price: string } {
  const dash = title.indexOf(" — ");
  if (dash === -1) return { name: title, price: "" };
  return { name: title.slice(0, dash), price: title.slice(dash + 3) };
}

export default function PricingPage({ content, config }: NativeRouteProps) {
  const sections = content.sections as Section[];
  const plans = sections.find((s) => s.id === "plans");
  const planCards = (plans?.items ?? []).filter((i): i is Plan => "featured" in i || "badge" in i);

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
                  <WeekResults className="quiet plan-week-results" />
                  <div className="plan-grid">
                    {planCards.map((p) => {
                      const { name, price } = planNamePrice(p.title);
                      const sp = price.indexOf(" ");
                      const amount = sp === -1 ? price : price.slice(0, sp);
                      const period = sp === -1 ? "" : price.slice(sp + 1);
                      return (
                      <div
                        key={p.title}
                        className={p.featured ? "card plan-card plan-featured" : "card plan-card"}
                      >
                        {p.badge ? <p className="plan-badge">{p.badge}</p> : null}
                        <h3>{name}</h3>
                        <p className="plan-price">
                          {amount}
                          {period ? <span className="plan-period"> {period}</span> : null}
                        </p>
                        <p className="plan-lead"><Rich text={p.body} /></p>
                        {p.features?.length ? (
                          <ul>
                            {p.features.map((f) => (
                              <li key={f}>{f}</li>
                            ))}
                          </ul>
                        ) : null}
                        {p.cta ? (
                          <CheckoutControl href={p.cta.href} label={p.cta.label} className="btn btn-primary plan-btn" marks={{ "data-shipsite-cta": "", "data-shipsite-moment": "pricing" }} />
                        ) : null}
                        {p.ctaNote ? <p className="plan-cta-note">{p.ctaNote}</p> : null}
                        {p.note ? (
                          <p className="quiet plan-note"><Rich text={p.note} /></p>
                        ) : null}
                        {p.terms ? <p className="plan-terms">{p.terms}</p> : null}
                      </div>
                      );
                    })}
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
                <div className={s.items?.length ? "sec-grid" : undefined} style={s.items?.length ? ({ "--sec-cols": "7fr 5fr" } as React.CSSProperties) : undefined}>
                  {s.items?.length ? (
                    <div className="cards">
                      {(s.items ?? []).map((it) => (
                        <div key={it.title} className="card">
                          <h3>{it.title}</h3>
                          <p className="quiet">{it.body}</p>
                        </div>
                      ))}
                    </div>
                  ) : null}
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
