import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";
import type { PageSection } from "@/lib/content";

/** The comparison page: the dated five-maker table first (that is why the
 *  visitor came), then how to choose, the methodology note, the questions,
 *  and a last action back to our own maker. */
export default function AdventCalendarComparisonPage({ content, config }: NativeRouteProps) {
  const strings = content.sections;
  const tableSection = strings.find((s) => s.id === "comparison-table");
  const rest = strings.filter((s) => s.id !== "comparison-table");

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <p className="lead page-lead"><Rich text={content.heroText} /></p>
            <div className="page-ctas">
              <Link href="/#maker" className="btn btn-primary">
                {content.ctas?.[0]?.label ?? "Build my calendar free"}
              </Link>
              <Link href="/pricing/" className="link-quiet">
                {content.ctas?.[1]?.label ?? "See the one-time Classic plan"}
              </Link>
            </div>
          </div>
        </section>

        {tableSection ? <ComparisonTable section={tableSection} /> : null}

        {rest.map((s) => (
          <section key={s.id} id={s.id} className="section">
            <div className="ss-container">
              <h2>{s.title}</h2>
              {s.id === "faq" ? (
                <>
                  <p className="quiet section-lead"><Rich text={s.body} /></p>
                  <SectionFaq content={content} />
                </>
              ) : s.table ? (
                <>
                  <div className={(s.items ?? []).length ? "sec-grid" : undefined}>
                    <p className={(s.items ?? []).length ? "quiet section-lead" : "quiet section-lead alone"}>
                      <Rich text={s.body} />
                    </p>
                    {(s.items ?? []).length ? (
                      <div className="cards two">
                        {(s.items ?? []).map((it) => (
                          <div key={it.title} className="card">
                            <h3>{it.title}</h3>
                            <p className="quiet">
                              <Rich text={it.body} />
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  <DatedTable table={s.table} />
                  {s.table.lastCheckedAt ? (
                    <p className="quiet table-date">
                      Figures copied from the dated table above — checked{" "}
                      <time dateTime={s.table.lastCheckedAt}>{s.table.lastCheckedAt}</time>.
                    </p>
                  ) : null}
                </>
              ) : s.itemRender === "table" && s.itemColumns ? (
                <>
                  <p className="quiet section-lead alone">
                    <Rich text={s.body} />
                  </p>
                  <ItemsTable items={s.items ?? []} columns={s.itemColumns} />
                </>
              ) : (
                <div className={(s.items ?? []).length ? "sec-grid" : undefined}>
                  <p className={(s.items ?? []).length ? "quiet section-lead" : "quiet section-lead alone"}>
                    <Rich text={s.body} />
                  </p>
                  {s.figure ? <SectionFigure kind={s.figure} /> : null}
                  {(s.items ?? []).length ? (
                    <div className="cards two">
                      {(s.items ?? []).map((it) => (
                        <div key={it.title} className="card">
                          <h3>{it.title}</h3>
                          <p className="quiet">
                            <Rich text={it.body} />
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              )}
            </div>
          </section>
        ))}

        <section className="section closing-section">
          <div className="ss-container closing-inner">
            <p>
              Every maker here can host a countdown. Only this one hands you the whole tool free, on the first screen, with
              no account.
            </p>
            <Link href="/#maker" className="linkrow closing-link">
              Build your calendar now →
            </Link>
            <Link href="/virtual-advent-calendar/" className="linkrow closing-link">
              New here? Read the virtual advent calendar guide →
            </Link>
            <Link href="/digital-advent-calendar/" className="linkrow closing-link">
              New to the idea? What a digital advent calendar is →
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** One dated table, used by the five-maker comparison table. */
function DatedTable({ table }: { table: NonNullable<PageSection["table"]> }) {
  return (
    <div className="table-wrap">
      <table className="ss-table">
        <caption>{table.caption}</caption>
        <thead>
          <tr>
            {table.columns.map((c, i) => (
              <th key={i} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={i}>
              {row.cells.map((cell, j) => (
                <td key={j} className={j === 0 ? "row-head" : undefined}>
                  {cell}
                  {j === row.cells.length - 1 && (row.sourceUrl || row.observedAt) ? (
                <>
                  {" "}
                  {row.sourceUrl ? (
                    <a className="table-source" href={row.sourceUrl} target="_blank" rel="noopener noreferrer">
                      Source
                    </a>
                  ) : null}
                  {row.sourceUrl && row.observedAt ? " · " : null}
                  {row.observedAt ? (
                    <span className="quiet">
                      read <time dateTime={row.observedAt}>{row.observedAt}</time>
                    </span>
                  ) : null}
                </>
              ) : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function ComparisonTable({ section }: { section: PageSection }) {
  const table = section.table;
  if (!table) return null;
  return (
    <section id={section.id} className="section">
      <div className="ss-container">
        <h2>{section.title}</h2>
        <p className="quiet section-lead alone"><Rich text={section.body} /></p>
        <DatedTable table={table} />
        {table.lastCheckedAt ? (
          <p className="quiet table-date">
            Prices and free-tier limits checked{" "}
            <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time> on each maker&apos;s own live pricing page.
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** A section's items as a two-column scannable table (the item title in the
 *  row-head column, its body beside it) instead of a card grid. */
function ItemsTable({
  items,
  columns,
}: {
  items: NonNullable<PageSection["items"]>;
  columns: string[];
}) {
  if (!items.length) return null;
  return (
    <div className="table-wrap">
      <table className="ss-table">
        <thead>
          <tr>
            {columns.map((c, i) => (
              <th key={i} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.title}>
              <td className="row-head">{it.title}</td>
              <td>
                <Rich text={it.body} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The maker's canvas drawn in code: the same 24-door grid the home builder
 *  starts from, every door still shut and waiting to be filled, with the
 *  three steps beside it. */
function SectionFigure({ kind }: { kind: NonNullable<PageSection["figure"]> }) {
  if (kind !== "maker-doors") return null;
  return (
    <figure className="door-flow">
      <div className="door-flow-track" aria-hidden="true">
        <div className="door-flow-mini">
          {Array.from({ length: 24 }, (_, i) => (
            <span key={i} />
          ))}
        </div>
        <div className="door-flow-steps">
          <span>name the calendar</span>
          <span className="door-flow-arrow">→</span>
          <span>fill all 24 doors</span>
          <span className="door-flow-arrow">→</span>
          <span>save · one link</span>
        </div>
      </div>
      <figcaption className="quiet">
        The maker&rsquo;s empty canvas: all twenty-four doors ready to be filled — a photo, a message or a link
        behind each — then one saved link to send. This is what the free tier gives away in full.
      </figcaption>
    </figure>
  );
}

