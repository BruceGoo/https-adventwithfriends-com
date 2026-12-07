// The site's shared header and footer, in the candlelit-paper design:
// Grandstander wordmark with a gold door mark, one short nav row that fits a
// phone, and the footer's three groups with the owner's smallprint.
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { SiteConfig } from "@/lib/site-config";

function navHref(href: string): string {
  return href === "/" ? "/" : href.endsWith("/") ? href : `${href}/`;
}

function isCurrent(href: string, pathname: string | undefined): boolean {
  if (!pathname) return false;
  const clean = pathname.replace(/\/+$/, "") || "/";
  return clean === (href === "/" ? "/" : href.replace(/\/+$/, ""));
}

export function SiteHeader({ config, pathname: pathnameProp, currentPath }: { config: SiteConfig; pathname?: string; currentPath?: string }) {
  const nav: { label: string; href: string }[] = config.nav;
  const pathname = usePathname();
  return (
    <>
    <a className="skip-link" href="#main">Skip to content</a>
    <header className="site-header">
      <div className="ss-container site-header-inner">
        <Link href="/" className="brand" aria-label={`${config.brandName} — home`}>
          {config.brandLogo ? (
            <img src={config.brandLogo} alt="" className="brand-logo" />
          ) : (
            <svg className="brand-mark" viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="3" fill="var(--accent)" />
              <rect x="7" y="7" width="10" height="10" rx="1.5" fill="var(--background)" />
              <circle cx="15" cy="15" r="1.6" fill="var(--accent)" />
            </svg>
          )}
          <span className="brand-name">{config.brandName}</span>
        </Link>
        <nav aria-label="Main" className="site-nav">
          {nav.map((item) => {
            const href = navHref(item.href);
            const current = isCurrent(href, currentPath ?? pathnameProp ?? pathname);
            return (
              <Link key={item.href} href={href} aria-current={current ? "page" : undefined} className="site-nav-link">
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link href="/" className="btn btn-primary site-header-cta">
          Build a calendar
        </Link>
      </div>
    </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const groups = config.footerGroups ?? [];
  return (
    <footer className="site-footer">
      <div className="ss-container site-footer-inner">
        <div className="site-footer-grid">
          {groups.map((group) => (
            <div key={group.title} className="site-footer-group">
              <h2 className="site-footer-title">{group.title}</h2>
              <ul className="site-footer-links">
                {group.links.map((link) => (
                  <li key={link.href}>
                    <Link href={navHref(link.href)}>{link.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <div className="site-footer-group">
            <h2 className="site-footer-title">One gold button, 24 doors</h2>
            <p className="quiet site-footer-blurb">
              Name the calendar, set the date and time zone, fill the doors, send one link.
            </p>
            <Link href="/" className="btn btn-primary">
              Build a calendar
            </Link>
          </div>
        </div>
        <p className="quiet site-footer-note">{config.footerNote}</p>
        <p className="quiet site-footer-note">
          Pages last updated{" "}
          <time dateTime="2026-12-05">5 December 2026</time>. Made with{" "}
          <a href="https://shipsite.ai">ShipSite.ai</a>.
        </p>
      </div>
    </footer>
  );
}
