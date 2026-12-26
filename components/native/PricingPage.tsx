import Link from "next/link";
import { Rich } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";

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

// Plan titles in the contract read "Free – try the maker" (en dash) or
// "Pro Calendar — $5.99 once" (em dash): the part after the dash is the
// price the card shows large, the part before it the plan's name.
function planNamePrice(title: string): { name: string; price: string; tagline: string } {
  // Only "$…" after the dash is a price; anything else ("try the maker") is
  // the plan's felt benefit and typesets where the price would sit, so the
  // Free card keeps the same anatomy as the paid ones.
  for (const dash of [" — ", " – "]) {
    const at = title.indexOf(dash);
    if (at !== -1 && title.slice(at + dash.length).startsWith("$")) {
      return { name: title.slice(0, at), price: title.slice(at + dash.length), tagline: "" };
    }
  }
  for (const dash of [" — ", " – "]) {
    const at = title.indexOf(dash);
    if (at !== -1) return { name: title.slice(0, at), price: "", tagline: title.slice(at + dash.length) };
  }
  return { name: title, price: "", tagline: "" };
}

// Free-first launch: a plan is free when its price is empty or $0; paid
// plans show their contract prices with a coming-soon note, nothing to buy.
function isFreePlan(p: Plan): boolean {
  const { price } = planNamePrice(p.title);
  return !price || price.startsWith("$0");
}

export default function PricingPage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const sections = content.sections as Section[];
  const plans = sections.find((s) => s.id === "plans");
  const planCards = (plans?.items ?? []) as Plan[];

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="page-hero">
          <div className="ss-container narrow">
            <h1>{content.h1}</h1>
            {content.heroText ? (
              <p className="lead">
                <Rich text={content.heroText} />
              </p>
            ) : null}
            {(content.ctas ?? []).map((cta) => (
              <p key={cta.href + cta.label} className="hero-ctas">
                <Link
                  href={cta.href}
                  className={(cta as { primary?: boolean }).primary ? "btn btn-primary" : "btn btn-ghost"}
                >
                  {cta.label}
                </Link>
              </p>
            ))}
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
                    {planCards.map((p) => {
                      const { name, price, tagline } = planNamePrice(p.title);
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
                        {price ? (
                          <p className="plan-price">
                            {amount}
                            {period ? <span className="plan-period"> {period}</span> : null}
                          </p>
                        ) : tagline ? (
                          <p className="plan-tagline">{tagline}</p>
                        ) : null}
                        <p className="plan-lead"><Rich text={p.body} /></p>
                        {p.features?.length ? (
                          <ul>
                            {p.features.map((f) => (
                              <li key={f}>{f}</li>
                            ))}
                          </ul>
                        ) : null}
                        {/* Free-first launch: paid plans show their contract
                            prices with nothing to buy today; the free plan
                            links straight to the builder on the home page. */}
                        {isFreePlan(p) ? (
                          <Link href="/" className="btn btn-primary plan-btn">
                            {strings.freeBuilderButton}
                          </Link>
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
                  {planCards.some((p) => !isFreePlan(p)) ? (
                    <p className="plan-cta-note quiet">{strings.comingSoon}</p>
                  ) : null}
                </div>
              </section>
            );
          }
          return (
            <section key={s.id} id={s.id} className="section">
              <div className="ss-container">
                <h2>{s.title}</h2>
                <p className="section-lead quiet"><Rich text={s.body} /></p>
                {s.table ? (
                  <>
                    <div className="table-wrap table-cards">
                      <table className="ss-table compare-table plan-table">
                        <caption>{s.table.caption}</caption>
                        <thead>
                          <tr>
                            <th scope="col" aria-label="Feature" />
                            {s.table.columns.slice(1).map((c) => (
                              <th key={c} scope="col">
                                {c}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody>
                          {s.table.rows.map((row, i) => (
                            <tr key={i}>
                              <th scope="row">{row.cells[0]}</th>
                              {row.cells.slice(1).map((cell, j) => (
                                <td key={j} data-label={s.table!.columns[j + 1]}>
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {s.table.lastCheckedAt ? (
                      <p className="quiet plan-note">
                        Checked <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time>.
                      </p>
                    ) : null}
                  </>
                ) : null}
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

        {content.faq?.length ? (
          <section className="section faq-section" id="faq">
            <div className="ss-container narrow">
              <h2>Frequently asked questions</h2>
              <div className="faq-list">
                {content.faq.map((f) => (
                  <details key={f.question} className="faq">
                    <summary>{f.question}</summary>
                    <p className="quiet">
                      <Rich text={f.answer} />
                    </p>
                  </details>
                ))}
              </div>
              <p className="quiet closing-echo">
                The whole job finishes on the <Link href="/#tool">calendar builder</Link> — free, no account.
              </p>
            </div>
          </section>
        ) : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
