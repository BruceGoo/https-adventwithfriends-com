"use client";

// The home page's live demo of the recipient's share link: the same recipient
// door grid (DoorGrid) a real /c/{id} page renders, driven by the example
// calendar. The demo day is pinned to 5 Dec 2026 — door 5 is today's door —
// so a visitor can see and open today's door on any visit, any day, exactly
// as their recipient will.
import DoorGrid, { type DoorGridDoor } from "@/components/native/advent/DoorGrid";
import { uiStringsFor } from "@/lib/ui-strings";

const strings = uiStringsFor("en");

const DEMO_TODAY = "2026-12-05";
const DEMO_CAL = { name: "For Anna", unlock_date: "2026-12-01", timezone: "Europe/Berlin" };

// Doors the pinned date has already opened: 1 photo, 2-5 messages (door 5 is
// today). Doors 6-24 stay locked with no content behind them — the same
// shape the server hands a public read for a not-yet-open door.
const OPEN_DOORS: DoorGridDoor[] = [
  { n: 1, kind: "photo", media_url: "/images/example-door-photo.jpg", media_kind: "photo" },
  { n: 2, kind: "message", text: strings.exampleMessage },
  { n: 3, kind: "message", text: "The tree goes up this weekend — bring the good scissors." },
  { n: 4, kind: "message", text: "Cocoa after the Christmas market, as always?" },
  { n: 5, kind: "message", text: "The wreath is on the door — it starts today. Come in!" },
];
const LOCKED_DOORS: DoorGridDoor[] = Array.from({ length: 19 }, (_, i) => ({ n: i + 6, kind: "hidden" }));

export default function DoorCalendarDemo() {
  return (
    <div
      className="door-demo"
      data-capability="door-page"
      data-operation="open-door"
      data-tool-id="door-page"
      data-state="ready"
      data-demo-today={DEMO_TODAY}
    >
      <p className="door-demo-head">
        <strong>For Anna</strong> — 5 of 24 doors open. 5 Dec is pinned as today so you can try it on any day.
      </p>
      <DoorGrid cal={DEMO_CAL} doors={[...OPEN_DOORS, ...LOCKED_DOORS]} todayIso={DEMO_TODAY} />
      <p className="quiet door-demo-note">
        This is what your recipient's link opens as: today's door (5) gives up its secret, the locked doors
        show only their dates until their day comes. Example photo: {strings.exampleCredit}
        <a href="https://www.rawpixel.com/image/6072426/free-public-domain-cc0-photo" target="_blank" rel="noopener noreferrer">
          rawpixel.com
        </a>.
      </p>
    </div>
  );
}
