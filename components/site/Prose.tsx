import type { ReactNode } from "react";
import type { PageContent, PageSection } from "@/lib/content";

/** Renders the approved copy's inline markdown links ([text](href)) without
 *  pulling in a markdown dependency: the copy only uses links and bold. */
export function Rich({ text }: { text?: string | null }) {
  const parts: ReactNode[] = [];
  if (!text) return null;
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*/g;
  let last = 0;
  let match: RegExpExecArray | null;
  let key = 0;
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    if (match[2]) {
      parts.push(
        <a key={key++} href={match[2]}>
          {match[1]}
        </a>,
      );
    } else if (match[3]) {
      parts.push(<strong key={key++}>{match[3]}</strong>);
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function SectionBody({ section }: { section: PageSection }) {
  // A body may carry more than one paragraph, separated by a blank line;
  // render each as its own paragraph.
  const paragraphs = (section.body ?? "").split("\n\n").filter((p) => p.trim().length > 0);
  return (
    <div className="prose">
      {paragraphs.map((p, i) => (
        <p key={i}>
          <Rich text={p} />
        </p>
      ))}
    </div>
  );
}

export function SectionTable({ section }: { section: PageSection }) {
  const table = section.table;
  if (!table) return null;
  return (
    <div>
      <div className="table-wrap">
        <table className="ss-table">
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
              <tr key={i}>
                {row.cells.map((cell, j) => (
                  <td key={j}>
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
      {table.lastCheckedAt ? (
        <p className="quiet table-date">
          Competitor rows checked{" "}
          <time dateTime={table.lastCheckedAt}>{table.lastCheckedAt}</time>.
        </p>
      ) : null}
    </div>
  );
}

export function SectionFaq({ content }: { content: PageContent }) {
  if (!content.faq?.length) return null;
  return (
    <div className="faq-list">
      {content.faq.map((item) => (
        <details key={item.question}>
          <summary>{item.question}</summary>
          <p>
            <Rich text={item.answer} />
          </p>
        </details>
      ))}
    </div>
  );
}

/** The shared section renderer: every section of the approved copy, in the
 *  order the copy lists it. */
export function SectionList({ content, extra }: { content: PageContent; extra?: (section: PageSection) => ReactNode | undefined }) {
  return (
    <>
      {content.sections.map((section) => {
        const custom = extra?.(section);
        if (custom !== undefined) return <section key={section.id} id={section.id} className="section">{custom}</section>;
        return (
          <section key={section.id} id={section.id} className="section">
            <div className="ss-container">
              <h2>{section.title}</h2>
              <SectionBody section={section} />
              {section.table ? <SectionTable section={section} /> : null}
              {section.items ? (
                <div className="card-grid">
                  {section.items.map((item) => (
                    <div key={item.title} className="card">
                      <h3>{item.title}</h3>
                      <p>
                        <Rich text={item.body} />
                      </p>
                    </div>
                  ))}
                </div>
              ) : null}
              {section.steps ? (
                <div className="step-list">
                  {section.steps.map((step, i) => (
                    <div key={step.title} className="step">
                      {!/^\d/.test(step.title) ? (
                        <div className="step-num" aria-hidden="true">
                          {i + 1}
                        </div>
                      ) : null}
                      <div>
                        <h3>{step.title}</h3>
                        <p className="quiet">
                          <Rich text={step.body} />
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        );
      })}
    </>
  );
}
