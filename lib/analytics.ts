"use client";

// The site's own event reporting, posted to this site's Worker route
// /api/_site/events (which stores the rows in D1). Four kinds:
// - page_view, marking the first view of a tab — or an arrival from another
//   host — as an entrance;
// - use, marking the visitor's first real action inside a tool (a door
//   opened, an example loaded, a calendar created or a door saved) — fired
//   once per page, never on page view;
// - task_error, reporting a core action failing, with the reason;
// - tool_job, reporting one job's outcome (success/error) with its duration,
//   flushed at the visitor's next action after the result, or when the tab
//   closes (sendBeacon).

let sentPageView = false;
let sentUse = false;
let flushInstalled = false;
let active: { job: string; start: number } | null = null;
let pending: { job: string; outcome: "success" | "error"; reason?: string; ms: number } | null = null;

function send(body: string, beacon = false): void {
  if (typeof window === "undefined") return;
  if (beacon && navigator.sendBeacon) {
    navigator.sendBeacon("/api/_site/events", new Blob([body], { type: "application/json" }));
    return;
  }
  fetch("/api/_site/events", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
    keepalive: true,
  }).catch(() => {});
}

export function reportEvent(type: string, props: Record<string, unknown> = {}): void {
  send(JSON.stringify({ name: type, props, path: window.location.pathname }));
}

export function reportPageView(): void {
  if (sentPageView) return;
  sentPageView = true;
  let entrance = true;
  try {
    if (sessionStorage.getItem("oadc-seen")) entrance = false;
    else sessionStorage.setItem("oadc-seen", "1");
  } catch {}
  if (!entrance && document.referrer) {
    try {
      entrance = new URL(document.referrer).host !== window.location.host;
    } catch {}
  }
  reportEvent("page_view", { entrance });
}

// Fired at the tool's own use points, once per page.
export function reportUse(tool: string, action: string): void {
  if (sentUse) return;
  sentUse = true;
  reportEvent("use", { tool, action });
}

export function beginJob(job: string): void {
  active = { job, start: Date.now() };
}

export function endJob(job: string, outcome: "success" | "error", reason?: string): void {
  if (active?.job !== job) return;
  pending = { job, outcome, reason, ms: Date.now() - active.start };
  active = null;
}

export function reportTaskError(reason: string): void {
  reportEvent("task_error", { reason });
}

export function flushJob(trigger: string): void {
  if (!pending) return;
  const p = pending;
  pending = null;
  send(
    JSON.stringify({
      name: "tool_job",
      props: { job: p.job, outcome: p.outcome, reason: p.reason, ms: p.ms, trigger },
      path: window.location.pathname,
    }),
    trigger === "leave",
  );
}

export function installJobFlush(): void {
  if (flushInstalled) return;
  flushInstalled = true;
  const act = (): void => flushJob("action");
  document.addEventListener("click", act, true);
  document.addEventListener("keydown", act, true);
  window.addEventListener("pagehide", () => flushJob("leave"));
}
