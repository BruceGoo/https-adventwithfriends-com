import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AdventCalendarComparisonPage from "./AdventCalendarComparisonPage";
import AdventCalendarMakerPage from "./AdventCalendarMakerPage";
import AdventCalendarWithPhotosAndVideosPage from "./AdventCalendarWithPhotosAndVideosPage";
import ContactPage from "./ContactPage";
import CookiesPage from "./CookiesPage";
import DigitalAdventCalendarPage from "./DigitalAdventCalendarPage";
import PricingPage from "./PricingPage";
import { PrivacyPage } from "./LegalPage";
import { RefundPage } from "./LegalPage";
import { TermsPage } from "./LegalPage";
import VirtualAdventCalendarPage from "./VirtualAdventCalendarPage";
import WithFriendsPage from "./WithFriendsPage";

// AUTO-COMPOSED by the per-route native authoring pass — entries are
// merged per route from each accepted patch; hand edits are overwritten.
// An unregistered route renders the deterministic composition.

export type NativeRouteProps = {
  route: Route;
  content: PageContent;
  config: SiteConfig;
};

export const nativeRoutes: Record<string, ComponentType<NativeRouteProps>> = {
  "/": HomePage,
  "/advent-calendar-comparison/": AdventCalendarComparisonPage,
  "/advent-calendar-maker/": AdventCalendarMakerPage,
  "/advent-calendar-with-photos-and-videos/": AdventCalendarWithPhotosAndVideosPage,
  "/contact/": ContactPage,
  "/cookies/": CookiesPage,
  "/digital-advent-calendar/": DigitalAdventCalendarPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
  "/virtual-advent-calendar/": VirtualAdventCalendarPage,
  "/with-friends/": WithFriendsPage,
};

