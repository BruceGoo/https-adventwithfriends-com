import type { ReactNode } from "react";
import Link from "next/link";
import { Rich, SectionFaq } from "@/components/site/Prose";
import { SiteHeader, SiteFooter } from "@/components/site/SiteChrome";

import type { NativeRouteProps } from "@/components/native/registry";

type Item = { title: string; body?: string | null };
type TableRow = {
  cells: string[];
  status?: string;
  recordKey?: string;
  observedAt?: string;
  sourceUrl?: string;
};
type TableData = {
  caption?: string | null;
  columns: string[];
  rows: TableRow[];
  lastCheckedAt?: string | null;
};
type Section = {
  id: string;
  title: string;
  body?: string | null;
  items?: Item[];
  table?: TableData;
};

/** The comparison page, in the approved composition: a page head (h1, one
 *  call to action), the what-differs prose, the one dated table (the date
 *  stated once in the sentence above it, a Source link on each competitor
 *  row), the verdict row — who each tool suits beside how this tool
 *  approaches it — and the FAQ closing the page. Sections render in the
 *  copy's order; nothing maps the site's other pages. */
export default function AdventCalendarComparisonPage({ content, config }: NativeRouteProps) {
  const sections = content.sections as Section[];

  const flow: ReactNode[] = [];
  for (let i = 0; i < sections.length; i++) {
    const s = sections[i];
    if (s.items?.length && !s.table) {
      const next = sections[i + 1];
      // The card section and the prose section that follows it share one
      // row, as the composition intent groups them; the copy's order holds.
      if (next && !next.items?.length && !next.table) {
        flow.push(
          <section className="section" key={`${s.id}-${next.id}`}>
            <div className="ss-container">
              <div className="sec-row">
                <div id={s.id}>
                  <h2>{s.title}</h2>
                  <div className="cards">
                    {s.items.map((item) => (
                      <div key={item.title} className="card">
                        <h3>{item.title}</h3>
                        <p className="quiet">
                          <Rich text={item.body ?? ""} />
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
                <div id={next.id}>
                  <h2>{next.title}</h2>
                  <Paragraphs text={next.body} />
                </div>
              </div>
            </div>
          </section>,
        );
        i++;
        continue;
      }
    }
    flow.push(
      <section key={s.id} id={s.id} className="section">
        <div className="ss-container">
          <h2>{s.title}</h2>
          <Paragraphs text={s.body} leadFirst={s.table != null} />
          {s.table ? <CompareTable table={s.table} /> : null}
        </div>
      </section>,
    );
  }

  return (
    <>
      <SiteHeader config={config} />
      <main id="main">
        <section className="section page-head">
          <div className="ss-container">
            <h1>{content.h1}</h1>
            <div className="page-ctas">
              {(content.ctas ?? []).map((cta) =>
                (cta as { primary?: boolean }).primary ? (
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

        {flow}

        <section className="section" id="faq">
          <div className="ss-container">
            <h2>Frequently asked questions</h2>
            <SectionFaq content={content} />
          </div>
        </section>
      </main>
      <SiteFooter config={config} />
    </>
  );
}

/** The dated comparison table. The checked date is stated once, in the
 *  sentence above; each competitor row carries its own Source link. On a
 *  phone the table restacks as labelled row cards, the tool name the
 *  stable header of each card. */
function CompareTable({ table }: { table: TableData }) {
  const own = table.rows.findIndex((row) => row.status === "working");
  return (
    <div className="table-wrap table-cards">
      <table className="ss-table compare-table">
        {table.caption ? <caption>{table.caption}</caption> : null}
        <thead>
          <tr>
            {table.columns.map((col) => (
              <th key={col} scope="col">
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((row, i) => (
            <tr key={row.recordKey ?? i} className={i === own ? "row-own" : undefined}>
              {row.cells.map((cell, j) => (
                <td key={j} data-label={table.columns[j]} className={j === 0 ? "cell-tool" : undefined}>
                  {cell}
                  {j === row.cells.length - 1 && row.sourceUrl ? (
                    <>
                      {" "}
                      <a className="table-source" href={row.sourceUrl}>
                        Source
                      </a>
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

/** A body may carry more than one paragraph, separated by a blank line;
 *  render each as its own paragraph, words as they are written. */
function Paragraphs({ text, leadFirst }: { text?: string | null; leadFirst?: boolean }) {
  if (!text) return null;
  const paragraphs = text.split("\n\n").filter((p) => p.trim().length > 0);
  return (
    <>
      {paragraphs.map((p, i) => (
        <p key={i} className={leadFirst && i === 0 ? "quiet section-lead" : "quiet"}>
          <Rich text={p} />
        </p>
      ))}
    </>
  );
}
