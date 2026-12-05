"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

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

export default function DoorPage() {
  const [cal, setCal] = useState<Calendar | null>(null);
  const [state, setState] = useState<"loading" | "locked" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [unlocked, setUnlocked] = useState<Set<number>>(new Set());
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
        setState("ready");
      })
      .catch(() => {
        setError("The calendar could not be loaded. Check your connection and try again.");
        setState("error");
      });
  }, [id]);

  const isOpen = useCallback(
    (door: Door) => localMidnight(door.n >= 1 && cal ? cal.unlock_date : cal?.unlock_date ?? "1970-01-01") <= localMidnight(today) && today >= doorDay(cal, door),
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
      const r = await fetch(`/api/calendars/${id}/open`, {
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
    return <div className="ss-container"><p className="door-status">Opening the calendar…</p></div>;
  }
  if (state === "missing") {
    return (
      <div className="ss-container">
      <p className="door-status">
        This calendar does not exist, or its link has expired. Ask the person who sent it for a fresh link.
      </p>
      </div>
    );
  }
  if (state === "error") {
    return <div className="ss-container"><p className="door-status">{error || "The calendar could not be loaded."}</p></div>;
  }

  if (state === "locked") {
    return (
      <div className="ss-container">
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
    <div className="door-page">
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
          const yt = door.youtube_url ? youtubeId(door.youtube_url) : null;
          return (
            <li key={door.n} className={open ? "door open" : "door locked-door"}>
              <button
                type="button"
                className="door-face"
                disabled={!open}
                aria-disabled={!open}
                onClick={() => open && openDoor(door.n)}
                aria-label={open ? `Open door ${door.n}` : `Door ${pad(door.n)} opens on ${doorDay(cal, door)}`}
              >
                <span className="door-num">{pad(door.n)}</span>
                {!open ? <span className="door-date">{doorDay(cal, door)}</span> : null}
              </button>
              {open && revealed ? (
                <div className="door-content">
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
  const start = localMidnight(cal.unlock_date);
  const [y, m, d] = cal.unlock_date.split("-").map(Number);
  const day = new Date(y, m - 1, d + door.n - 1);
  return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`;
}
