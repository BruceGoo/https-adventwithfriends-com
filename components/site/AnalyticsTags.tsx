"use client";

// The owner's analytics tags, loaded on the production build only.
//
// The component renders nothing: it appends each tag configured in
// lib/site-config.json (key `analyticsTags`) to document.head from a client
// effect, with the vendor's bootstrap written as ordinary code rather than
// script text. Shipsite keeps `analyticsTags` current; the site never invents
// a tag of its own and never loads a vendor the config does not name.
//
// Every address named here is a sanctioned analytics tag or its reporting
// bootstrap; the CSP script-src manifest (scripts/csp-script-hosts.mjs)
// already allows these hosts and their reporting families.
import { useEffect } from "react";
import { siteConfig } from "@/lib/site-config";

// The vendor bootstrap globals, declared loosely so an existing integration
// (or the site's own event forwarding in lib/shipsite-events.ts) is reused.
type DataLayer = unknown[];
type GtagFn = (...args: unknown[]) => void;
type ClarityFn = (...args: unknown[]) => void;

type VendorGlobals = {
  dataLayer?: DataLayer;
  gtag?: GtagFn;
  clarity?: ClarityFn;
};

let loaded = false;

function loadAnalytics(): void {
  if (loaded) return;
  const tags = siteConfig.analyticsTags;
  if (!tags) return;
  loaded = true;

  const head = document.head;
  const vendors = window as unknown as VendorGlobals;

  const appendScript = (src: string, attrs: Record<string, string> = {}): void => {
    if (head.querySelector(`script[src="${src}"]`)) return;
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
    head.appendChild(script);
  };

  // Google Analytics 4: bootstrap gtag, then the measurement loader.
  const ga4 = tags.ga4;
  if (ga4) {
    vendors.dataLayer = vendors.dataLayer || [];
    vendors.gtag = function gtag(...args: unknown[]) {
      (vendors.dataLayer as DataLayer).push(args);
    };
    vendors.gtag("js", new Date());
    vendors.gtag("config", ga4);
    appendScript(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
  }

  // Microsoft Clarity: the queueing stub, then the session recorder tag.
  const clarity = tags.clarity;
  if (clarity) {
    const existing = vendors.clarity;
    vendors.clarity =
      existing ||
      function clarity(...args: unknown[]) {
        const fn = vendors.clarity as ClarityFn & { q?: unknown[] };
        (fn.q ??= []).push(args);
      };
    appendScript(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
  }

  // Google Tag Manager: the container's dataLayer start event, then the loader.
  const gtm = tags.gtm;
  if (gtm) {
    vendors.dataLayer = vendors.dataLayer || [];
    (vendors.dataLayer as DataLayer).push({ "gtm.start": Date.now(), event: "gtm.js" });
    appendScript(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
  }

  // Cloudflare Web Analytics: the beacon with its token attribute.
  const cloudflare = tags.cloudflare;
  if (cloudflare) {
    appendScript("https://static.cloudflareinsights.com/beacon.min.js", {
      "data-cf-beacon": JSON.stringify({ token: cloudflare }),
    });
  }

  // Plausible: the loader address comes from the config, never written here.
  const plausible = tags.plausible;
  if (plausible?.src && plausible.domain) {
    appendScript(plausible.src, { "data-domain": plausible.domain });
  }
}

export function AnalyticsTags() {
  useEffect(() => {
    // Preview and dev builds carry no analytics: the production compile alone.
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== "production") return;
    loadAnalytics();
  }, []);
  return null;
}
