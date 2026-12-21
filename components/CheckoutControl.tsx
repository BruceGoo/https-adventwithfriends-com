"use client";

// One checkout control for every buy surface. The site is free-first: sign-in
// and payments are not connected yet, so a checkout link must never sit in the
// prerendered HTML for a visitor's browser navigation to follow (QA,
// run_2afe66e8-919: /api/pay/checkout answered a click with raw JSON). The
// control instead asks the backend whether the plan is ready — GET
// /api/pay/plan's offers (a sale cannot start before the Worker lists one) and
// GET /api/auth/config's sign_in_ready — and renders the real checkout anchor
// only once the plan reports the tier ready. Until then the same control is a
// disabled "Coming soon" button: it keeps its funnel marks and its place on
// the page, but carries no href and no checkout mark (this launch is
// free-first: no checkout control of any kind sits on a page; the platform's
// own later change re-adds the mark when payments are connected). When the
// platform turns payments on, hydration flips the control to the real link —
// no further code change.
//
// Non-checkout hrefs (a plan card that links /pricing/) pass through as a
// plain link: they were never a checkout.

import { useEffect, useState } from "react";
import Link from "next/link";
import { isCheckoutHref } from "@/components/Paywall";
import type { CSSProperties, MouseEvent as ReactMouseEvent } from "react";

export type CommerceState = {
  /** The backend's listed offers, in their own shape (ids, tiers, objects); null until fetched. */
  offers: unknown[] | null;
  /** GET /api/auth/config's sign_in_ready; null until fetched or the ask failed. */
  signInReady: boolean | null;
};

// One fetch pair per page load, shared by every control on the page.
let commercePromise: Promise<CommerceState> | null = null;

/** Whether a listed offer stands for this tier: "classic", "classic-intro"/"classic-trial",
 * an id that starts with the tier, or an object carrying the tier as id/tier/tierId/plan. */
function offerMatchesTier(entry: unknown, tier: string): boolean {
  const t = tier.toLowerCase();
  if (typeof entry === "string") {
    const e = entry.toLowerCase();
    return e === t || e.startsWith(`${t}-`);
  }
  if (entry && typeof entry === "object") {
    const o = entry as Record<string, unknown>;
    return [o.id, o.tier, o.tierId, o.plan].some((v) => typeof v === "string" && v.toLowerCase() === t);
  }
  return false;
}

async function fetchCommerceState(): Promise<CommerceState> {
  const state: CommerceState = { offers: null, signInReady: null };
  const ask = { headers: { accept: "application/json" } };
  try {
    const [plan, auth] = await Promise.all([
      fetch("/api/pay/plan", ask).then((r) => (r.ok ? r.json() : null)).catch(() => null),
      fetch("/api/auth/config", ask).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (plan && Array.isArray(plan.offers)) state.offers = plan.offers;
    if (auth && typeof auth.sign_in_ready === "boolean") state.signInReady = auth.sign_in_ready;
  } catch {
    /* offline or the Worker did not answer: stay coming-soon, never a dead link */
  }
  return state;
}

export function useCommerceReadiness(): CommerceState {
  const [state, setState] = useState<CommerceState>({ offers: null, signInReady: null });
  useEffect(() => {
    let alive = true;
    commercePromise ??= fetchCommerceState();
    commercePromise
      .then((s) => {
        if (alive) setState(s);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return state;
}

export type CheckoutControlProps = {
  /** The offer's link: a checkout ("/api/pay/checkout?plan=…") or another page ("/pricing/"). */
  href: string;
  /** The plan's tier id (data-product), matched against the backend's offers;
   * derived from the href's plan= query when omitted. */
  tierId?: string;
  /** The control's words once the checkout is ready: "Get Classic — $9.99 once". */
  label: string;
  /** The words while the checkout is not ready; "Coming soon". */
  comingSoonLabel?: string;
  className?: string;
  style?: CSSProperties;
  /** Funnel marks spread over both states (data-shipsite-cta, data-shipsite-moment, …). */
  marks?: Record<string, string>;
};

/** The real checkout anchor, once the plan reports the tier ready. While the
 * checkout opens (navigation may take a beat), the button says so: aria-busy
 * for assistive tech, and the state clears on its own if the navigation is
 * cancelled so it never stays stuck busy. */
function ReadyCheckout({ href, label, className, style, marks }: Omit<CheckoutControlProps, "tierId" | "comingSoonLabel">) {
  const [opening, setOpening] = useState(false);
  const open = (_event: ReactMouseEvent<HTMLAnchorElement>) => {
    setOpening(true);
    window.setTimeout(() => setOpening(false), 4000);
  };
  return (
    <a href={href} rel="nofollow" onClick={open} aria-busy={opening || undefined} {...marks} data-state="ready" className={className} style={style}>
      {label}
    </a>
  );
}

export function CheckoutControl({ href, tierId, label, comingSoonLabel = "Coming soon", className, style, marks }: CheckoutControlProps) {
  const commerce = useCommerceReadiness();
  if (!isCheckoutHref(href)) {
    return <Link href={href} className={className} style={style} {...marks}>{label}</Link>;
  }
  const tier = (tierId ?? new URLSearchParams(href.split("?")[1] ?? "").get("plan") ?? "").toLowerCase();
  const ready = (commerce.offers ?? []).some((entry) => offerMatchesTier(entry, tier));
  const common = { className, style, ...marks, "data-product": tier };
  if (!ready) {
    // Present, hooked and marked, but disabled with no href: a browser
    // navigation cannot reach the checkout route while it is not ready.
    return (
      <button type="button" disabled {...common} data-state="coming-soon">
        {comingSoonLabel}
      </button>
    );
  }
  return <ReadyCheckout href={href} label={label} className={className} style={style} marks={marks} />;
}
