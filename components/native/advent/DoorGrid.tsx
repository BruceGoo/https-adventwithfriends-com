"use client";

// The recipient's 24-door grid, shared by the real /c/{id} page (DoorPage)
// and by the home page's live demo of it (DoorCalendarDemo). Every door is a
// [data-door] tile with data-kind and data-state: locked doors keep
// data-state="locked", show their date and open nothing; an open door opens
// its [data-reveal] card with the date and the content behind it.
import { useCallback, useMemo, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

const strings = uiStringsFor("en");

export type DoorGridDoor = {
  n: number;
  kind: string;
  text?: string | null;
  media_url?: string | null;
  media_kind?: string | null;
  youtube_url?: string | null;
};

export type DoorGridCalendar = {
  name: string;
  unlock_date: string;
  timezone: string;
};

export function pad(n: number) {
  return String(n).padStart(2, "0");
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

// The door's date the way a reader says it: "5 Dec".
export function humanDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// The calendar date a door lands on: door 1 opens on the calendar's unlock
// date, door n n-1 days later.
export function doorDay(cal: DoorGridCalendar | null, n: number): string {
  if (!cal) return "";
  const [y, m, d] = cal.unlock_date.split("-").map(Number);
  const day = new Date(y, m - 1, d + n - 1);
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}

export default function DoorGrid({
  cal,
  doors,
  todayIso,
  onOpenDoor,
}: {
  cal: DoorGridCalendar | null;
  doors: DoorGridDoor[];
  todayIso: string;
  onOpenDoor?: (n: number) => void;
}) {
  const [unlocked, setUnlocked] = useState<Set<number>>(new Set());
  const [peeked, setPeeked] = useState<Set<number>>(new Set());

  const sorted = useMemo(() => doors.slice().sort((a, b) => a.n - b.n), [doors]);

  const openDoor = useCallback(
    (n: number) => {
      setUnlocked((prev) => new Set(prev).add(n));
      if (onOpenDoor) onOpenDoor(n);
    },
    [onOpenDoor],
  );

  const closeDoor = useCallback((n: number) => {
    setUnlocked((prev) => {
      const cp = new Set(prev);
      cp.delete(n);
      return cp;
    });
    setPeeked((prev) => {
      const cp = new Set(prev);
      cp.delete(n);
      return cp;
    });
  }, []);

  const peekDoor = useCallback((n: number) => {
    setPeeked((prev) => new Set(prev).add(n));
  }, []);

  return (
    <ol className="door-grid">
      {sorted.map((door) => {
        const doorIso = doorDay(cal, door.n);
        const isOpen = Boolean(todayIso && doorIso && doorIso <= todayIso);
        const revealed = unlocked.has(door.n);
        const isToday = Boolean(todayIso) && doorIso === todayIso;
        const yt = door.youtube_url ? youtubeId(door.youtube_url) : null;
        return (
          <li key={door.n} className={isOpen ? "door open" : "door locked-door"}>
            <button
              type="button"
              className={`door-face ${isOpen ? (revealed ? "is-open" : "is-closed") : "is-locked locked"} ${
                isToday ? "today" : ""
              }`}
              data-door
              data-door-number={door.n}
              data-kind={door.kind || (isOpen ? "empty" : "hidden")}
              data-state={revealed ? "open" : isOpen ? "closed" : "locked"}
              onClick={() => (isOpen ? openDoor(door.n) : peekDoor(door.n))}
              aria-label={isOpen ? `Open door ${door.n}` : `Door ${pad(door.n)} opens on ${humanDate(doorIso)}`}
            >
              <span className="door-num">{pad(door.n)}</span>
              {!isOpen ? <span className="door-date">{humanDate(doorIso)}</span> : null}
            </button>
            {isOpen && revealed ? (
              <div className="door-content" data-reveal data-reveal-door={door.n}>
                <p className="door-content-date">{humanDate(doorIso)}</p>
                {door.text ? <p>{door.text}</p> : null}
                {door.media_url && door.media_kind === "photo" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={door.media_url} alt={`Behind door ${door.n}`} loading="lazy" />
                ) : null}
                {door.media_url && door.media_kind !== "photo" ? (
                  <audio controls src={door.media_url} aria-label={`Behind door ${door.n}`} />
                ) : null}
                {yt ? (
                  // The no-iframe path: a thumbnail facade that opens the
                  // video on YouTube's own watch page.
                  <a
                    className="yt-facade"
                    href={`https://www.youtube-nocookie.com/watch?v=${yt}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Watch behind door ${door.n} on YouTube`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`}
                      alt={`Behind door ${door.n}`}
                      loading="lazy"
                    />
                    <span className="yt-facade-label" aria-hidden="true">▶</span>
                  </a>
                ) : null}
                <button type="button" className="door-close" onClick={() => closeDoor(door.n)}>
                  {strings.close}
                </button>
              </div>
            ) : !isOpen && peeked.has(door.n) ? (
              <div className="door-content door-content-locked" data-reveal data-reveal-door={door.n}>
                <p className="door-content-date">{strings.doorOpens} {humanDate(doorIso)}</p>
                <button type="button" className="door-close" onClick={() => closeDoor(door.n)}>
                  {strings.close}
                </button>
              </div>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
