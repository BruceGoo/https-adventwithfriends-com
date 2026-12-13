import type { ComponentType } from "react";

import type { Route, SiteConfig } from "../../lib/site-config";

import type { PageContent } from "../../lib/content";

import HomePage from "./HomePage";
import AdventCalendarComparisonPage from "./AdventCalendarComparisonPage";
import VirtualAdventCalendarPage from "./VirtualAdventCalendarPage";
import DigitalAdventCalendarPage from "./DigitalAdventCalendarPage";
import AdventCalendarWithPhotosAndVideosPage from "./AdventCalendarWithPhotosAndVideosPage";
import AdventCalendarMakerPage from "./AdventCalendarMakerPage";
import ContactPage from "./ContactPage";
import PricingPage from "./PricingPage";
import { PrivacyPage } from "./LegalPage";
import { RefundPage } from "./LegalPage";
import { TermsPage } from "./LegalPage";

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
  "/virtual-advent-calendar/": VirtualAdventCalendarPage,
  "/digital-advent-calendar/": DigitalAdventCalendarPage,
  "/advent-calendar-with-photos-and-videos/": AdventCalendarWithPhotosAndVideosPage,
  "/advent-calendar-maker/": AdventCalendarMakerPage,
  "/contact/": ContactPage,
  "/pricing/": PricingPage,
  "/privacy/": PrivacyPage,
  "/refund/": RefundPage,
  "/terms/": TermsPage,
};

