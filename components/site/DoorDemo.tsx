"use client";

// The home page's live demo of the recipient's share link: the same recipient
// door grid (DoorGrid) a real /c/{id} page renders, driven by the example
// calendar. The demo day is pinned to 5 Dec 2026 — door 5 is today's door —
// so a visitor can see and open today's door on any visit, any day, exactly
// as their recipient will. Below the grid, the same open-door interaction as
// the real door page, on a pick of three filled doors.
import { useState } from "react";
import DoorGrid, { type DoorGridDoor } from "@/components/native/advent/DoorGrid";
import { uiStringsFor, formatMessage } from "@/lib/ui-strings";

const strings = uiStringsFor("en");

const DEMO_TODAY = "2026-12-05";
const DEMO_CAL = { name: "For Anna", unlock_date: "2026-12-01", timezone: "Europe/Berlin" };

// Doors the pinned date has already opened: 1 photo, 2-5 messages (door 5 is
// today). Doors 6-24 stay locked with no content behind them — the same
// shape the server hands a public read for a not-yet-open door.
const OPEN_DOORS: DoorGridDoor[] = [
  { n: 1, kind: "photo", media_url: "/images/example-door-photo.jpg", media_kind: "photo" },
  { n: 2, kind: "message", text: strings.exampleMessage },
  { n: 3, kind: "message", text: strings.exampleMessage3 },
  { n: 4, kind: "message", text: strings.exampleMessage4 },
  { n: 5, kind: "message", text: strings.exampleMessage5 },
];
const LOCKED_DOORS: DoorGridDoor[] = Array.from({ length: 19 }, (_, i) => ({ n: i + 6, kind: "hidden" }));

// The three doors the pick-a-door control opens, in the demo's own shape.
const DEMO_CONTENT: Record<number, { title: string; text?: string; photo?: boolean }> = {
  1: { title: strings.photoEntry, photo: true },
  2: { title: strings.message, text: strings.exampleMessage },
  3: { title: strings.message, text: strings.exampleMessage3 },
};

export default function DoorCalendarDemo() {
  const [pick, setPick] = useState(3);
  const [revealed, setRevealed] = useState<number | null>(null);
  const open = () => setRevealed(pick);
  const shown = revealed ? DEMO_CONTENT[revealed] : null;

  return (
    <div
      className="door-demo"
      data-capability="door-page-demo"
      data-operation="open-door"
      data-tool-id="door-page-demo"
      data-state={revealed ? "success" : "ready"}
      data-demo-today={DEMO_TODAY}
    >
      <p className="door-demo-head">
        <strong>For Anna</strong> — 5 of 24 doors open. 5 Dec is pinned as today so you can try it on any day.
      </p>
      <DoorGrid cal={DEMO_CAL} doors={[...OPEN_DOORS, ...LOCKED_DOORS]} todayIso={DEMO_TODAY} />
      <div className="door-demo-controls">
        <label htmlFor="demo-door">
          {strings.demoDoorLabel}
        </label>
        <select
          id="demo-door"
          className="field"
          data-tool-input="door"
          value={pick}
          onChange={(e) => setPick(Number(e.target.value))}
        >
          {[1, 2, 3].map((n) => (
            <option key={n} value={n}>
              {formatMessage("{name} {n}", { name: strings.door, n })}
            </option>
          ))}
        </select>
        <button type="button" className="btn btn-secondary" onClick={open} data-door-open data-jtbd-action="open-door">
          {strings.demoOpenDoor}
        </button>
      </div>
      <div className="door-demo-reveal" data-tool-output data-shipsite-result data-state={shown ? "success" : "empty"}>
        {shown ? (
          <>
            <h3>{formatMessage("{name} {n}", { name: strings.door, n: revealed ?? 0 })}</h3>
            {shown.photo ? (
              <figure>
                <img src="/images/example-door-photo.jpg" alt="A homemade advent calendar card, photographed flat on a table" width={480} height={320} loading="lazy" />
                <figcaption>{strings.exampleCredit}<a href="https://www.rawpixel.com/image/6072426/free-public-domain-cc0-photo" target="_blank" rel="noopener noreferrer">rawpixel.com</a>.</figcaption>
              </figure>
            ) : (
              <p>{shown.text}</p>
            )}
          </>
        ) : (
          <p className="quiet">{strings.previewEmpty}</p>
        )}
      </div>
      <p className="quiet door-demo-note">
        This is what your recipient's link opens as: today's door (5) gives up its secret, the locked doors
        show only their dates until their day comes. Open the full{" "}
        <a href="/c/view/">example calendar</a> or start yours from it in the builder above.{" "}
        {strings.exampleCredit}
        <a href="https://www.rawpixel.com/image/6072426/free-public-domain-cc0-photo" target="_blank" rel="noopener noreferrer">
          rawpixel.com
        </a>.
      </p>
    </div>
  );
}
