"use client";

// The recipient's door page — tool spec door-page, operation "open-door".
// The root carries data-capability/data-operation; every door is a [data-door]
// tile with data-kind and data-state (locked doors keep their state and show
// their date on tap); an opened door renders its [data-reveal] card with the
// date and the content behind the door.
import { useCallback, useEffect, useMemo, useState } from "react";
import { uiStringsFor } from "@/lib/ui-strings";

const strings = uiStringsFor("en");

type Door = {
  n: number;
  kind: string;
  text?: string | null;
  media_url?: string | null;
  media_kind?: string | null;
  youtube_url?: string | null;
};
type Calendar = {
  id: string;
  name: string;
  unlock_date: string;
  timezone: string;
  password_protected?: boolean;
  state?: string;
  doors: Door[];
  opens?: number;
};

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function ymdInTimezone(date: Date, timeZone: string): string {
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    return fmt.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function localMidnight(dateStr: string): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);
  return m ? m[1] : null;
}

// The door's date the way a reader says it: "5 Dec".
function humanDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

export default function DoorPage() {
  const [cal, setCal] = useState<Calendar | null>(null);
  const [state, setState] = useState<"loading" | "locked" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState<Set<number>>(new Set());
  const [peeked, setPeeked] = useState<Set<number>>(new Set());
  const [today, setToday] = useState<string>("");

  const id = useMemo(() => {
    if (typeof window === "undefined") return "";
    const m = window.location.pathname.match(/^\/c\/([A-Za-z0-9]+)/);
    return m ? m[1] : "";
  }, []);

  useEffect(() => {
    if (!id) {
      setState("missing");
      return;
    }
    // The exported shell ships marked data-shipsite-calendar="missing" (its
    // literal id is never a real calendar) and the Worker re-marks it only
    // when it can prove the truth: stripped for an existing calendar, kept
    // for a missing one, "error" when the lookup itself failed. Marked pages
    // say so directly instead of firing a request their own API would
    // refuse.
    const shellState = document.documentElement.getAttribute("data-shipsite-calendar");
    if (shellState === "missing") {
      setState("missing");
      return;
    }
    if (shellState === "error") {
      setError("We could not check this calendar just now. Reload the page to try again.");
      setState("error");
      return;
    }
    fetch(`/api/calendars/${id}`)
      .then(async (r) => {
        const body = await r.json().catch(() => null);
        if (!r.ok) {
          if (body?.error) setError(String(body.error));
          setState(r.status === 404 ? "missing" : "error");
          return;
        }
        setCal(body as Calendar);
        setToday(ymdInTimezone(new Date(), (body as Calendar).timezone || "UTC"));
        // A password calendar the visitor has not unlocked yet shows the
        // password form first; until then it renders no door grid at all.
        setState((body as Calendar).state === "locked" ? "locked" : "ready");
      })
      .catch(() => {
        setError("The calendar could not be loaded. Check your connection and try again.");
        setState("error");
      });
  }, [id]);

  // The server already gates content by date in the calendar's time zone, so
  // a door is openable exactly when its date has arrived in that zone.
  const isOpen = useCallback(
    (door: Door) => Boolean(cal && today && doorDay(cal, door) <= today),
    [cal, today],
  );

  const openDoor = useCallback(
    async (n: number) => {
      setUnlocked((prev) => new Set(prev).add(n));
      fetch(`/api/calendars/${id}/open`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ door: n }),
      }).catch(() => {});
    },
    [id],
  );

  const unlock = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      setError("");
      const r = await fetch(`/api/calendars/${id}/unlock`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ password }),
      }).catch(() => null);
      const body = r ? await r.json().catch(() => null) : null;
      if (r?.ok && body?.id) {
        window.location.reload();
      } else {
        setError(body?.error === undefined ? "That password did not unlock this calendar." : String(body.error));
      }
    },
    [id, password],
  );

  const doors = useMemo(() => (cal?.doors ?? []).slice().sort((a, b) => a.n - b.n), [cal]);

  if (state === "loading") {
    return (
      <div className="ss-container" data-capability="door-page" data-tool-id="door-page" data-state="loading">
        <p className="door-status">Opening the calendar…</p>
      </div>
    );
  }
  if (state === "missing") {
    return (
      <div className="ss-container" data-capability="door-page" data-tool-id="door-page" data-state="missing">
      <p className="door-status">
        This calendar does not exist, or its link has expired. Ask the person who sent it for a fresh link.
      </p>
      <p className="door-status">
        <a href="/">Build an advent calendar of your own</a>
      </p>
      </div>
  );
  }
  if (state === "error") {
    return (
      <div className="ss-container" data-capability="door-page" data-tool-id="door-page" data-state="error">
        <p className="door-status">{error || "The calendar could not be loaded."}</p>
        <p className="door-status">
          <a href={`/c/${id}`}>Reload this page</a>
        </p>
      </div>
    );
  }

  if (state === "locked") {
    return (
      <div className="ss-container" data-capability="door-page" data-tool-id="door-page" data-state="password">
      <form className="door-unlock" onSubmit={unlock}>
        <h1>{cal?.name || "A private advent calendar"}</h1>
        <p>This calendar has a password. Enter it to open its doors.</p>
        <label htmlFor="door-password">Password</label>
        <input
          id="door-password"
          type="password"
          name="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
        <button type="submit">Open the calendar</button>
        {error ? <p role="alert">{error}</p> : null}
      </form>
      </div>
    );
  }

  const openCount = doors.filter((d) => isOpen(d)).length;

  return (
    <div
      className="door-page"
      data-capability="door-page"
      data-operation="open-door"
      data-tool-id="door-page"
      data-state="ready"
    >
      <header className="door-head">
        <h1>{cal?.name || "A private advent calendar"}</h1>
        <p>
          Doors open one a day, at midnight in {cal?.timezone || "UTC"}. {openCount} of {doors.length} have opened
          {today ? <> — today is {today}</> : null}.
        </p>
      </header>
      <ol className="door-grid">
        {doors.map((door) => {
          const open = isOpen(door);
          const revealed = unlocked.has(door.n);
          const doorIso = doorDay(cal, door);
          const isToday = Boolean(today) && doorIso === today;
          const yt = door.youtube_url ? youtubeId(door.youtube_url) : null;
          return (
            <li key={door.n} className={open ? "door open" : "door locked-door"}>
              <button
                type="button"
                className={`door-face ${open ? (revealed ? "is-open" : "is-closed") : "is-locked locked"} ${
                  isToday ? "today" : ""
                }`}
                data-door
                data-door-number={door.n}
                data-kind={door.kind || (open ? "empty" : "hidden")}
                data-state={revealed ? "open" : open ? "closed" : "locked"}
                onClick={() => (open ? void openDoor(door.n) : setPeeked((prev) => new Set(prev).add(door.n)))}
                aria-label={open ? `Open door ${door.n}` : `Door ${pad(door.n)} opens on ${humanDate(doorIso)}`}
              >
                <span className="door-num">{pad(door.n)}</span>
                {!open ? <span className="door-date">{humanDate(doorIso)}</span> : null}
              </button>
              {open && revealed ? (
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
                  <button
                    type="button"
                    className="door-close"
                    onClick={() =>
                      setUnlocked((prev) => {
                        const cp = new Set(prev);
                        cp.delete(door.n);
                        return cp;
                      })
                    }
                  >
                    {strings.close}
                  </button>
                </div>
              ) : !open && peeked.has(door.n) ? (
                <div className="door-content door-content-locked" data-reveal data-reveal-door={door.n}>
                  <p className="door-content-date">{strings.doorOpens} {humanDate(doorIso)}</p>
                  <button
                    type="button"
                    className="door-close"
                    onClick={() =>
                      setPeeked((prev) => {
                        const cp = new Set(prev);
                        cp.delete(door.n);
                        return cp;
                      })
                    }
                  >
                    {strings.close}
                  </button>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function doorDay(cal: Calendar | null, door: Door): string {
  if (!cal) return "";
  const [y, m, d] = cal.unlock_date.split("-").map(Number);
  const day = new Date(y, m - 1, d + door.n - 1);
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
