"use client";

// This week's real results, read live from the site's own store
// (GET /api/_site/stats): the number of calendars made here in the last
// seven days. The count is the real one from the database — never invented,
// never rounded up; when the fetch fails or the store has not answered yet
// the line is simply not shown.
import { useEffect, useState } from "react";

import { formatMessage, uiStringsFor } from "@/lib/ui-strings";

export default function WeekResults({ className = "quiet week-results" }: { className?: string }) {
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/_site/stats", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? (res.json() as Promise<{ calendarsLastWeek?: unknown }>) : null))
      .then((body) => {
        const n = body?.calendarsLastWeek;
        if (alive && typeof n === "number" && Number.isFinite(n) && n >= 0) setCount(n);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (count === null) return null;
  const strings = uiStringsFor("en");
  return (
    <p className={className} data-results-count="calendars">
      {formatMessage(strings.weekResultsLabel, { n: count })}
    </p>
  );
}
