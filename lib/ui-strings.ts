// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a visitor reads comes
// from here: a tool's labels, buttons, placeholders, progress and result
// states, error messages and their fixes, aria-labels, the header's and the
// footer's own words. A component never writes a sentence inline.
//
// How a page uses it: the page (a server component) knows its language
// (the resolved locale's code, or siteConfig.language) and passes
// `uiStringsFor(language)` to its "use client" tool as a prop; the tool
// renders `t.someKey`. This module imports nothing, so a client component
// that does import it ships only these strings, never lib/site-config.json.
// A new language is then a data change: add its entry below and its pages
// under /{code}/, and no component changes.

/** Every string the site's own code uses, in the primary language. */
const primary = {
  // Advent builder
  nameLabel: "Calendar name",
  namePlaceholder: "For Anna, from Tom",
  tzLabel: "Time zone",
  tzHint: "Doors unlock at midnight in this time zone.",
  dateLabel: "First door opens",
  notReady: "Name the calendar",
  yourNameLabel: "Your name (optional)",
  yourNamePlaceholder: "Tom",
  madeBy: "from",
  ready: "The builder is ready below — name it, pick the date, create.",
  moreOptions: "More options",
  create: "Create my calendar",
  creating: "Creating…",
  fillHeading: "Fill the 24 doors",
  fillLead: "Pick any door to open its editor.",
  door: "Door",
  filledCount: "doors filled",
  outputEmpty: "No doors filled yet — pick a door and put something behind it.",
  photoEntry: "Photo",
  youtubeEntry: "YouTube video",
  empty: "empty",
  filled: "filled",
  message: "Message",
  photo: "Photo",
  youtube: "YouTube",
  messageLabel: "Message for this door",
  messagePlaceholder: "Something kind for December",
  photoLabel: "Door photo",
  videoLabel: "Public YouTube link",
  videoPlaceholder: "https://www.youtube.com/watch?v=…",
  saveDoor: "Save this door",
  saved: "Saved",
  clearDoor: "Clear this door",
  shareHeading: "Your calendar is saved",
  shareLead: "Send the share link to your person; keep the edit link to yourself.",
  shareLink: "Share link",
  editLink: "Secret edit link",
  copy: "Copy",
  copied: "Copied",
  open: "Open",
  error: "Something went wrong saving. Try again.",
  invalidYoutube: "Enter a valid YouTube link.",
  dateInvalid: "Type the first door's date as Dec 1 or 2026-12-01.",
  saveError: "This door did not save — the server said no. Nothing is lost; try again.",
  localSaveNote: "Saved on this device only — our server was unreachable just now. The share link opens on this browser; create the calendar again once you are back online to keep it on our server.",
  draftNote: "Doors you fill now are saved with the calendar when you create it.",
  exampleLabel: "Try an example",
  builderHeading: "Build your calendar",
  exampleMessage: "Day two, and the house already smells of cinnamon. One small light each evening until you are here. Merry December, Anna.",
  exampleCredit: "Example photo (CC0 1.0) by ",
  doorSelector: "Door being edited",
  doorNumberLabel: "Door number",
  // Home demo + recipient preview
  demoDoorLabel: "Choose a door",
  demoOpenDoor: "Open this door",
  previewHeading: "See it as your recipient does",
  previewDateLabel: "A day in December",
  previewDateHint: "Type Dec 5 or 2026-12-05.",
  previewDatePlaceholder: "Dec 5",
  previewInvalid: "Type a date as Dec 5 or 2026-12-05.",
  previewEmpty: "Nothing behind this door yet.",
  exampleMessage3: "First snowy walk of the season — boots by the door, cocoa after.",
  exampleMessage4: "Cocoa after the Christmas market, as always?",
  exampleMessage5: "Day five: a snowy walk through the old town at dusk, and the wreath is finally up. Come in from the cold.",
  // Contact form
  contactName: "Your name",
  contactEmail: "Your email",
  contactMessage: "Your message",
  contactMessagePlaceholder: "Include the calendar link and which door misbehaved.",
  send: "Send message",
  sending: "Sending…",
  contactSent: "Thank you — your message is sent. It is stored and will be read, and we answer within a couple of days.",
  contactError: "The message did not go through. Please try again.",
  contactRequired: "Please add your email and a message.",
  contactNeedMessage: "Please write a message.",
  contactNeedEmail: "Please add a valid email address so we can reply.",
  // Door page
  doorLocked: "Locked",
  doorOpens: "Opens",
  close: "Close",
  today: "Today",
  // The two promises the frozen copy commits to, kept in one place so they
  // are worded identically wherever they appear — never twice on one page.
  promiseComplete: "The free calendar is complete: 24 doors, photos, messages, video doors, and no view cap on the recipient's side.",
  promiseValid: "Your calendar stays online all season — we keep free calendars until 31 January, and Pro Calendar calendars never expire.",
  // The free tier's calendar cap (three calendars a season): what the visitor
  // reads when a fourth creation is stopped, the way back to the calendars
  // they already made, and the Season Pass allowance that lifts the cap.
  limitHeading: "The free plan makes 3 calendars a season",
  limitBody: "Your calendars are saved and stay yours — keep filling their 24 doors any time.",
  limitOpenExisting: "Open a calendar you made",
  limitFreeLabel: "Free",
  limitPaidLabel: "Season Pass",
  // Every upgrade moment leads with the contract's entry offer: Pro Calendar,
  // $5.99 once, straight to the site's own checkout. Season Pass is the
  // comparison on the pricing page, never a second button at a paywall moment.
  offerEntryButton: "Get Pro Calendar — $5.99",
  offerEntryTerms: "One-time payment. This calendar never expires.",
  resultOfferTitle: "Make this calendar Pro",
  offerBullet1: "No ads and no credit line on the shared page",
  offerBullet2: "Bigger doors: photos up to 50 MB, videos up to 200 MB",
  offerBullet3: "This calendar never expires — reopen it for years",
  // The over-5 MB photo moment, rendered right under the door's photo control.
  limitPhotoTitle: "“{name}” is {size} — free doors take photos up to 5 MB",
  limitPhotoWorkaround: "Shrink the photo below 5 MB and it still fills the door free.",
  limitPhotoPaidLabel: "Pro Calendar",
  // Free-first launch: no checkout anywhere. The shared page carries the
  // free calendar's credit line (said before sharing, at the share moment),
  // and the pricing page presents paid plans as coming soon.
  shareCreditNote: "The shared page carries a small “Made with Online Advent Calendar” credit line.",
  creditLine: "Made with Online Advent Calendar",
  comingSoon: "Coming soon — paid plans are not on sale yet.",
  freeBuilderButton: "Build a free calendar",
  // This week's real results, read live from the site's own store: never a
  // rounded-up or invented count — the line only shows the true number.
  weekResultsLabel: "{n} calendars made here in the last 7 days",
} satisfies Record<string, string>;

export type UiStringKey = keyof typeof primary;
export type UiStrings = Record<UiStringKey, string>;

/** Each secondary language, keyed by its locale code ("es", "pt"). Written
 * for that market, not translated word for word: its examples, units and
 * genres are the ones its visitors know. A key left out shows the primary
 * text, which QA reports on that locale's pages. */
const translations: Record<string, Partial<UiStrings>> = {
};

/** The strings of one language, the primary text filling any key it lacks. */
export function uiStringsFor(language: string): UiStrings {
  const code = (language || "").trim().toLowerCase();
  const own = translations[code] ?? translations[code.split("-")[0]] ?? {};
  return { ...primary, ...own } as UiStrings;
}

/** Fill "{name}" slots: formatMessage(t.toolErrorTooLarge, { limit: "50 MB" }). */
export function formatMessage(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (slot, name: string) => (name in values ? String(values[name]) : slot));
}

/** A number as this language writes it (1,234.5 or 1.234,5). */
export function formatNumber(value: number, language: string, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(language || "en", options).format(value);
}

/** A price in its own currency, as this language writes it (R$ 29,90, 9,99 €). */
export function formatPrice(amount: number, currency: string, language: string): string {
  return new Intl.NumberFormat(language || "en", { style: "currency", currency }).format(amount);
}
