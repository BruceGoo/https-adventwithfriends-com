import Link from "next/link";
import AdventBuilder from "@/components/native/advent/AdventBuilder";
import DoorCalendarDemo from "@/components/site/DoorDemo";
import WeekResults from "@/components/site/WeekResults";
import { Rich } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";
import { uiStringsFor } from "@/lib/ui-strings";

import type { NativeRouteProps } from "@/components/native/registry";

type Step = { title: string; body: string };
type Item = { title: string; body: string };
type Table = {
  caption: string;
  columns: string[];
  rows: Array<{ cells: string[]; status?: string; recordKey?: string; observedAt?: string }>;
  lastCheckedAt?: string;
};
type Section = {
  id: string;
  title: string;
  body?: string;
  steps?: Step[];
  items?: Item[];
  table?: Table;
  image?: { src: string; alt: string; caption?: string; credit?: string; sourceUrl?: string };
};

function Figure({ image }: { image: NonNullable<Section["image"]> }) {
  return (
    <figure className="door-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={image.src} alt={image.alt} loading="lazy" />
      {image.caption ? <figcaption>{image.caption}</figcaption> : null}
      {image.credit && image.sourceUrl ? (
        <figcaption className="quiet figure-credit">
          Photo:{" "}
          <a href={image.sourceUrl} target="_blank" rel="noopener noreferrer">
            {image.credit}
          </a>
        </figcaption>
      ) : null}
    </figure>
  );
}

/** A card body may carry several short paragraphs separated by a blank line;
 *  they render as one scannable list (a bulleted item per lead-in phrase) so
 *  long bodies never read as a wall; a single paragraph stays a paragraph. */
function CardParas({ body }: { body?: string }) {
  const paras = (body ?? "")
    .split("\n\n")
    .filter((p) => p.trim().length > 0);
  if (paras.length === 0) return null;
  if (paras.length === 1) {
    return (
      <p className="quiet">
        <Rich text={paras[0]} />
      </p>
    );
  }
  return (
    <ul className="card-list">
      {paras.map((p, i) => (
        <li key={i} className="quiet">
          <Rich text={p} />
        </li>
      ))}
    </ul>
  );
}

function TableBlock({ table }: { table: Table }) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.lastCheckedAt ? (
        <p className="quiet table-checked">
          Last checked <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time> against the live tool.
        </p>
      ) : null}
    </div>
  );
}

export default function HomePage({ content, config }: NativeRouteProps) {
  const strings = uiStringsFor("en");
  const sections = content.sections as Section[];

  // The owner's order for the page: the tool is the first screen, then what
  // the free tier can do, then the three steps — all before the demo — with
  // the rest of the sections (share, door ideas, who it is for, free vs paid,
  // closing) after the demo.
  const earlyIds = new Set(["what-free-includes", "whats-actually-free", "how-it-works"]);
  const early = sections.filter((s) => earlyIds.has(s.id));
  const late = sections.filter((s) => !earlyIds.has(s.id));

  // The section's prose and cards share the feature line with its table as
  // their aside, so no half of the screen is empty. One composition, used by
  // every fact section on the page. A section with no cards to sit beside the
  // table keeps the short lead above the long table instead — a one-sided
  // grid would leave a whole column of empty air beside it.
  const factGrid = (s: Section) => {
    const items = s.items ?? [];
    if (items.length === 0) {
      // The lead beside the table keeps the whole feature line filled: a
      // stacked lead over a full-width table leaves a one-sided stretch of
      // empty screen beside the short paragraph.
      return (
        // columns as a custom property so the shared ≤900px rule can still collapse the grid
        <div className="sec-grid" style={{ "--sec-cols": "7fr 5fr" } as React.CSSProperties}>
          <p className="section-lead quiet"><Rich text={s.body} /></p>
          {s.table ? <TableBlock table={s.table} /> : null}
        </div>
      );
    }
    return (
      <div className="sec-grid" style={{ "--sec-cols": "7fr 5fr" } as React.CSSProperties}>
        <div>
          <p className="section-lead quiet"><Rich text={s.body} /></p>
          <div className="cards">
            {items.map((it) => (
              <div key={it.title} className="card">
                <h3>{it.title}</h3>
                <p className="quiet"><Rich text={it.body} /></p>
              </div>
            ))}
          </div>
        </div>
        {s.table ? <TableBlock table={s.table} /> : null}
      </div>
    );
  };

  const sectionMarkup: Record<string, (s: Section) => React.ReactNode> = {
    "what-free-includes": factGrid,
    "whats-actually-free": factGrid,
    "how-it-works": (s) => (
      <div className="steps-wrap">
        <ol className="steps">
          {(s.steps ?? []).map((st) => (
            <li key={st.title} className="step">
              <h3>{st.title}</h3>
              <p className="quiet">{st.body}</p>
            </li>
          ))}
        </ol>
        {s.image ? <Figure image={s.image} /> : null}
      </div>
    ),
    "door-ideas": factGrid,
    "who-it-is-for": (s) => (
      <>
        <p className="section-lead quiet"><Rich text={s.body} /></p>
        <div className="cards three">
          {(s.items ?? []).map((it) => (
            <div key={it.title} className="card">
              <h3>{it.title}</h3>
              <CardParas body={it.body} />
            </div>
          ))}
        </div>
      </>
    ),
    "free-vs-paid": (s) => (
      <div className="sec-grid" style={{ "--sec-cols": "7fr 5fr" } as React.CSSProperties}>
        <div>
          <div className="card">
            <h3>The free calendar</h3>
            <p className="quiet"><Rich text={s.body} /></p>
          </div>
          {(s.items ?? []).map((it) => (
            <div key={it.title} className="card paid-card">
              <h3>{it.title}</h3>
              <p className="quiet"><Rich text={it.body} /></p>
              <Link href="/pricing/" className="linkrow">
                See Classic on the pricing page →
              </Link>
            </div>
          ))}
        </div>
        {s.image ? <Figure image={s.image} /> : null}
      </div>
    ),
    "start-tonight": (s) => (
      <div className="closing-inner">
        <p><Rich text={s.body} /></p>
        <Link href="#maker" className="linkrow closing-link">
          Build the calendar now →
        </Link>
      </div>
    ),
  };

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="stage" id="maker">
          <div className="ss-container stage-grid">
            <div className="heroTop">
              <h1 className="hero-title">{content.h1}</h1>
            </div>
            <div className="heroSide">
              <img src="/images/hero-candle-window.png" alt={content.hero?.alt ?? "A candle-lit window at dusk"} className="hero-img" />
              <p className="quiet figure-credit hero-credit">{content.hero?.credit}</p>
            </div>
            <div className="tool">
              <h2 className="tool-heading">{strings.builderHeading}</h2>
              <AdventBuilder strings={strings} />
              <WeekResults />
            </div>
          </div>
          {/* The one-sentence explanation sits below the tool, not above it:
             the first screen is the creator card itself — fields, door grid,
             start button — and the prose reads after the visitor is done
             looking at the tool. */}
          <div className="ss-container stage-lead">
            <p className="lead"><Rich text={content.heroText} /></p>
          </div>
          {/* A landing point drawn in code — the 24-door motif and the four
             steps — so the text run under the tool is not a wall of prose. */}
          <div className="ss-container">
            <figure className="door-flow">
              <div className="door-flow-track" aria-hidden="true">
                <div className="door-flow-mini">
                  {Array.from({ length: 24 }, (_, i) => (
                    <span key={i} />
                  ))}
                </div>
                <div className="door-flow-steps">
                  <span>Fill the 24 doors</span>
                  <span className="door-flow-arrow">→</span>
                  <span>Save</span>
                  <span className="door-flow-arrow">→</span>
                  <span>Share one link</span>
                  <span className="door-flow-arrow">→</span>
                  <span>A door opens each day</span>
                </div>
              </div>
              <figcaption className="quiet">From empty doors to a shared calendar — the whole flow, free.</figcaption>
            </figure>
          </div>
        </section>

        {early.map((s) => (
          <section key={s.id} id={s.id} className="home-section">
            <div className="ss-container">
              <h2>{s.title}</h2>
              {sectionMarkup[s.id]?.(s) ?? (
                <>
                  <Rich text={s.body ?? ""} />
                  <div className="cards">
                    {(s.items ?? []).map((it) => (
                      <div key={it.title} className="card">
                        <h3>{it.title}</h3>
                        <p className="quiet">
                          <Rich text={it.body} />
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        ))}

        <section className="home-section demo-section" id="demo">
          <div className="ss-container">
            <h2>What a finished calendar looks like</h2>
            <div className="mini-stage">
              <DoorCalendarDemo />
            </div>
          </div>
        </section>

        {late.map((s) => (
          <section key={s.id} id={s.id} className="home-section">
            <div className="ss-container">
              <h2>{s.title}</h2>
              {sectionMarkup[s.id]?.(s) ?? (
                <>
                  <Rich text={s.body ?? ""} />
                  <div className="cards">
                    {(s.items ?? []).map((it) => (
                      <div key={it.title} className="card">
                        <h3>{it.title}</h3>
                        <p className="quiet">
                          <Rich text={it.body} />
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        ))}

        <section className="home-section faq-section" id="faq">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <div className="faq-list">
              {(content.faq ?? []).map((f) => (
                <details key={f.question} className="faq">
                  <summary>{f.question}</summary>
                  <p className="quiet">{f.answer}</p>
                </details>
              ))}
            </div>
            <p className="quiet closing-echo">
              Ready to give one?{" "}
              <a href="#maker">Build your advent calendar above</a>.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}
