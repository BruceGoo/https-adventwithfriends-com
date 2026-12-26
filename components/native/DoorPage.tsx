"use client";

// The recipient's door page — tool spec door-page, operation "open-door".
// The root carries data-capability/data-operation; the 24 [data-door] tiles
// and their [data-reveal] cards are the shared recipient grid (DoorGrid), the
// same component the home page's live demo drives.
import { useCallback, useEffect, useMemo, useState } from "react";
import DoorGrid, { doorDay } from "@/components/native/advent/DoorGrid";
import { uiStringsFor } from "@/lib/ui-strings";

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

function ymdInTimezone(date: Date, timeZone: string): string {
  try {
    const fmt = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
    return fmt.format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export default function DoorPage() {
  const strings = uiStringsFor("en");
  const [cal, setCal] = useState<Calendar | null>(null);
  const [state, setState] = useState<"loading" | "locked" | "ready" | "missing" | "error">("loading");
  const [error, setError] = useState("");
  const [password, setPassword] = useState("");
  const [today, setToday] = useState<string>("");

  const id = useMemo(() => {
    if (typeof window === "undefined") return "";
    const m = window.location.pathname.match(/^\/c\/([A-Za-z0-9]+)/);
    return m ? m[1] : "";
  }, []);

  // A calendar created while the server was unreachable lives only in this
  // browser's storage; its share link renders the saved draft instead of a
  // "does not exist" dead end.
  const useLocalDraft = (): boolean => {
    try {
      const raw = localStorage.getItem(`advent-local-${id}`);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as Calendar | null;
      if (!parsed || parsed.id !== id || !Array.isArray(parsed.doors)) return false;
      setCal(parsed);
      setToday(ymdInTimezone(new Date(), parsed.timezone || "UTC"));
      setState("ready");
      return true;
    } catch {
      return false;
    }
  };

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
      if (useLocalDraft()) return;
      setState("missing");
      return;
    }
    if (shellState === "error") {
      setError("We could not check this calendar just now. Reload the page to try again.");
      setState("error");
      return;
    }
    // The creator's edit link (/c/{id}?edit=…) forwards its token, so the
    // API's creator read answers; a plain share link fetches the recipient
    // view exactly as before.
    const edit = new URLSearchParams(window.location.search).get("edit") || "";
    fetch(`/api/calendars/${id}${edit ? `?edit=${encodeURIComponent(edit)}` : ""}`)
      .then(async (r) => {
        const body = await r.json().catch(() => null);
        if (!r.ok) {
          if (body?.error) setError(String(body.error));
          if (r.status === 404 && useLocalDraft()) return;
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
        if (useLocalDraft()) return;
        setError("The calendar could not be loaded. Check your connection and try again.");
        setState("error");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // The server already gates content by date in the calendar's time zone, so
  // a door is openable exactly when its date has arrived in that zone.
  const isOpen = useCallback(
    (door: Door) => Boolean(cal && today && doorDay(cal, door.n) <= today),
    [cal, today],
  );

  // The grid tracks which doors are revealed; this only reports the open
  // back to the server so the creator's open count stays true.
  const postOpen = useCallback(
    (n: number) => {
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
      <DoorGrid cal={cal} doors={doors} todayIso={today} onOpenDoor={postOpen} />
      <p className="door-credit">
        <a href="/">{strings.creditLine}</a>
      </p>
    </div>
  );
}
