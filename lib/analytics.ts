"use client";

// The site's own event reporting, posted to this site's Worker route
// /api/_site/events (which stores the rows in D1). Three kinds:
// - page_view, marking the first view of a tab — or an arrival from another
//   host — as an entrance;
// - task_error, reporting a core action failing, with the reason;
// - tool_job, reporting one job's outcome (success/error) with its duration,
//   flushed at the visitor's next action after the result, or when the tab
//   closes (sendBeacon).

let sentPageView = false;
let flushInstalled = false;
let active: { job: string; start: number } | null = null;
let pending: { job: string; outcome: "success" | "error"; reason?: string; ms: number } | null = null;

// A stable per-tab session id so one visit's events can be read together
// (QA's browsers name their visit; a visitor's events get a random id).
function sessionId(): string {
  try {
    let s = sessionStorage.getItem("oadc-sid");
    if (!s) {
      s =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `s-${Math.random().toString(36).slice(2)}`;
      sessionStorage.setItem("oadc-sid", s);
    }
    return s;
  } catch {
    return "";
  }
}

function send(name: string, props: Record<string, unknown>, beacon = false): void {
  if (typeof window === "undefined") return;
  const body = JSON.stringify({ name, props, path: window.location.pathname, sid: sessionId() });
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
  send(type, props);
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

export function beginJob(job: string): void {
  active = { job, start: Date.now() };
  // The core task starting is recorded the moment the visitor starts it.
  reportEvent("task_start", { job });
}

export function endJob(job: string, outcome: "success" | "error", reason?: string): void {
  if (active?.job !== job) return;
  const ms = Date.now() - active.start;
  pending = { job, outcome, reason, ms };
  active = null;
  if (outcome === "success") reportEvent("task_complete", { job, ms });
}

export function reportTaskError(reason: string): void {
  reportEvent("task_error", { reason });
}

// The visitor taking a result out of the tool (copying the share or edit
// link, opening the send panel) is an export.
export function reportExport(method: string): void {
  reportEvent("export", { method });
}

export function flushJob(trigger: string): void {
  if (!pending) return;
  const p = pending;
  pending = null;
  send(
    "tool_job",
    { job: p.job, outcome: p.outcome, reason: p.reason, ms: p.ms, trigger },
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
