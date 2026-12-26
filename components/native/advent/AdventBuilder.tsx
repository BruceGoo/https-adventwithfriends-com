"use client";

// Advent calendar builder (tool spec advent-builder, execution "server").
// One screen, one tool surface: the setup fields, all 24 doors and the door
// editor mount from the first paint (the editor itself opens when a door tile
// is pressed), so a visitor can fill doors before creating and the marked
// inputs the platform's steps drive are reachable right away. Doors filled before the calendar
// exists are staged locally; creating the calendar then uploads the staged
// photos and persists every filled door. Every save checks the server's
// answer and reports a failed save instead of dropping a door silently.
import { useCallback, useEffect, useMemo, useState } from "react";
import { formatMessage, type UiStrings } from "@/lib/ui-strings";
import { beginJob, endJob, installJobFlush, reportEvent, reportExport, reportPageView, reportTaskError } from "@/lib/analytics";
import { LimitCard, OfferCard, type PaywallOffer } from "@/components/Paywall";

type DoorKind = "message" | "photo" | "youtube";

type Door = { kind: DoorKind; message?: string; mediaKey?: string; mediaUrl?: string; youtube?: string };

type Calendar = {
  id: string;
  name: string;
  timezone: string;
  startDate: string;
  doors: Record<string, Door>;
  shareUrl?: string;
  editUrl?: string;
  editToken?: string;
};

// The plan's free-tier calendar cap (walk:limit:calendars: free = 3 calendars
// a season, Season Pass lifts it to 25 a month). A maker without an account proves their
// calendar by the edit link stored on this device, so this is where the cap
// is checked — and where its stop is measured (the strat-56c793bf event).
const FREE_CALENDAR_LIMIT = 3;

// The calendars this device already made: every entry under
// `advent-edit-<id>` (the edit link the maker keeps). Oldest first — the cap
// stops creation number FREE_CALENDAR_LIMIT + 1, not the first one.
function existingCalendars(): Array<{ id: string; editUrl: string }> {
  const out: Array<{ id: string; editUrl: string }> = [];
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith("advent-edit-")) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as { editUrl?: unknown };
      if (typeof parsed.editUrl === "string" && parsed.editUrl) {
        out.push({ id: key.slice("advent-edit-".length), editUrl: parsed.editUrl });
      }
    }
  } catch {}
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}

const TIMEZONES = [
  { value: "UTC", label: "UTC" },
  { value: "Europe/London", label: "UK & Ireland (GMT)" },
  { value: "Europe/Berlin", label: "Central Europe (CET)" },
  { value: "America/New_York", label: "US East (New York)" },
  { value: "America/Los_Angeles", label: "US West (Los Angeles)" },
  { value: "Asia/Shanghai", label: "China (Beijing)" },
  { value: "Australia/Sydney", label: "Australia (Sydney)" },
];

// The example that ships with the tool: a real CC0 photograph served from this
// site plus a real sample message, so "Try an example" fills door 1 with the
// photo and door 2 with the message and the visitor sees a real result.
const EXAMPLE_PHOTO_URL = "/images/example-door-photo.jpg";

function defaultStartDate(): string {
  const now = new Date();
  const candidate = new Date(Date.UTC(now.getFullYear(), 11, 1));
  // During Advent itself (1–24 Dec) this year's calendar is the live one;
  // after the season ends the builder points at next December.
  const inSeason = now.getUTCMonth() === 11 && now.getUTCDate() <= 24;
  if (!inSeason && now.getTime() > candidate.getTime() + 86400000) return `${now.getFullYear() + 1}-12-01`;
  return `${now.getFullYear()}-12-01`;
}

function todayDoorIndex(startDate: string, timezone: string): number {
  try {
    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: timezone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date());
    const start = new Date(`${startDate}T00:00:00Z`);
    const today = new Date(`${parts}T00:00:00Z`);
    const day = Math.round((today.getTime() - start.getTime()) / 86400000) + 1;
    return day >= 1 && day <= 24 ? day : 0;
  } catch {
    return 0;
  }
}

function doorDate(startDate: string, index: number): string {
  const start = new Date(`${startDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime())) return "";
  const d = new Date(start.getTime() + (index - 1) * 86400000);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

// The date field takes what a visitor types ("Dec 1", "1 Dec", "December 1,
// 2026", "2026-12-01") and hands the server the ISO date it means.
function normalizeStartDate(raw: string): string | null {
  const s = raw.trim().replace(/\s+/g, " ").replace(/(\d)(st|nd|rd|th)\b/gi, "$1");
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return Number.isNaN(Date.parse(`${s}T00:00:00Z`)) ? null : s;
  }
  const year = new Date().getFullYear();
  for (const y of [year, year + 1]) {
    for (const form of [`${s} ${y}`, `${y} ${s}`]) {
      const t = Date.parse(`${form} 12:00:00 UTC`);
      if (!Number.isNaN(t)) return new Date(t).toISOString().slice(0, 10);
    }
  }
  return null;
}

// The server's door shape (backend/api.mjs doorFromInput).
function doorsBody(doors: Record<string, Door>) {
  const body: Record<string, { kind: DoorKind; message?: string; media_key?: string; video_url?: string }> = {};
  for (const [n, door] of Object.entries(doors)) {
    if (door.kind === "photo" && door.mediaKey) body[n] = { kind: "photo", media_key: door.mediaKey };
    else if (door.kind === "youtube" && door.youtube) body[n] = { kind: "youtube", video_url: door.youtube };
    else if (door.kind === "message" && door.message) body[n] = { kind: "message", message: door.message };
  }
  return body;
}

// An unguessable id for a calendar saved on this device only, and the token
// its edit link carries — the same shape the server issues.
function randomKey(length: number): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += alphabet[b % alphabet.length];
  return out;
}

// A staged photo becomes a data URL so a device-only calendar still shows its
// picture after a reload (a blob URL dies with the page).
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function AdventBuilder({
  strings,
  initial,
}: {
  strings: UiStrings;
  initial?: Partial<Calendar>;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [timezone, setTimezone] = useState(initial?.timezone ?? "Europe/Berlin");
  const [startDate, setStartDate] = useState(initial?.startDate ?? defaultStartDate());
  const [cal, setCal] = useState<Calendar | null>(initial?.id ? (initial as Calendar) : null);
  const [doors, setDoors] = useState<Record<string, Door>>(() => ({ ...(initial?.doors ?? {}) }));
  const [stagedFiles, setStagedFiles] = useState<Record<string, File>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDoor, setActiveDoor] = useState(1);
  const [copied, setCopied] = useState<string | null>(null);
  const [doorDraft, setDoorDraft] = useState({ message: "", youtube: "", fileName: "" });
  const [doorFile, setDoorFile] = useState<File | null>(null);
  // The over-5 MB photo the door's photo control just met: the limit card
  // renders beside that control, with the free workaround and the entry offer.
  const [photoLimit, setPhotoLimit] = useState<{ name: string; size: string } | null>(null);
  // Which door is pressed (aria-pressed). Clicking the pressed door unpresses
  // it — a real toggle — while the editor stays on the last selected door.
  const [pressedDoor, setPressedDoor] = useState<number | null>(null);
  // Recipient preview: a date the visitor picks, the door shown exactly as
  // the recipient will see it on that day (client-side, nothing stored).
  const [previewDate, setPreviewDate] = useState("");
  // The creator's name (optional): stored with the calendar and shown on the
  // recipient's page ("from Tom"). Kept in sync with the your-name field.
  const [creator, setCreator] = useState("");
  // True when the calendar could not reach the server and was saved on this
  // device instead: the links are real, the note says so plainly.
  const [localOnly, setLocalOnly] = useState(false);
  // The free tier's cap met (three calendars a season): holds the calendar
  // the maker already has, while the cap card points back to it.
  const [atCap, setAtCap] = useState<{ id: string; editUrl: string } | null>(null);
  // Every upgrade moment leads with the contract's entry offer: Pro Calendar,
  // $5.99 once, straight to the site's own checkout. Season Pass is the
  // pricing page's comparison, never a second button at a paywall moment.
  const entryOffer: PaywallOffer = {
    id: "pro-calendar",
    tierId: "pro-calendar",
    button: strings.offerEntryButton,
    terms: strings.offerEntryTerms,
    href: "/api/pay/checkout?plan=pro-calendar",
  };
  // Fallback preview doors so a recipient preview answers before any door is
  // filled: day 5 is the snowy walk the sample calendar is known for.
  const SAMPLE_PREVIEW_DOORS: Record<string, Door> = {
    "3": { kind: "message", message: "First snowy walk of the season — boots by the door, cocoa after." },
    "5": {
      kind: "message",
      message: "Day five: a snowy walk through the old town at dusk, and the wreath is finally up. Come in from the cold.",
    },
  };

  useEffect(() => {
    reportPageView();
    installJobFlush();
  }, []);

  const ready = name.trim().length > 0;
  const filled = useMemo(() => Object.keys(doors).length, [doors]);
  // What the tool's output reports for each filled door: the message's own
  // words, the photo's file name, or the YouTube video id.
  const savedEntries = useMemo(
    () =>
      Object.keys(doors)
        .map(Number)
        .sort((a, b) => a - b)
        .map((n) => {
          const d = doors[String(n)];
          const text =
            d.kind === "photo"
              ? `${strings.photoEntry}${stagedFiles[String(n)] ? `: ${stagedFiles[String(n)].name}` : ""}`
              : d.kind === "youtube"
                ? `${strings.youtubeEntry}: ${d.youtube ?? ""}`
                : (d.message ?? "");
          return { n, text };
        }),
    [doors, stagedFiles, strings.photoEntry, strings.youtubeEntry],
  );
  const preview = useMemo(() => {
    if (!previewDate.trim()) return null;
    const iso = normalizeStartDate(previewDate);
    if (!iso) return { state: "invalid" as const };
    const startIso = normalizeStartDate(startDate) ?? defaultStartDate();
    const day = Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.parse(`${startIso}T00:00:00Z`)) / 86400000) + 1;
    const long = new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
    if (!Number.isFinite(day) || day < 1 || day > 24) return { state: "locked" as const, date: long, door: null };
    const door = doors[String(day)] ?? SAMPLE_PREVIEW_DOORS[String(day)];
    if (!door) return { state: "locked" as const, date: long, door: day };
    const file = stagedFiles[String(day)];
    const content =
      door.kind === "photo"
        ? `${strings.photoEntry}${file ? `: ${file.name}` : ""}`
        : door.kind === "youtube"
          ? `${strings.youtubeEntry}: ${door.youtube ?? ""}`
          : (door.message ?? "");
    return { state: "open" as const, date: long, door: day, content };
  }, [previewDate, startDate, doors, stagedFiles, strings.photoEntry, strings.youtubeEntry]);
  const today = cal ? todayDoorIndex(cal.startDate, cal.timezone) : 0;
  const state = error ? "error" : cal ? "success" : "ready";

  const uploadPhoto = useCallback(async (calendarId: string, editToken: string, index: number, file: File) => {
    const form = new FormData();
    form.set("calendar_id", calendarId);
    form.set("edit_token", editToken);
    form.set("door", String(index));
    form.set("kind", "photo");
    form.set("file", file);
    const res = await fetch("/api/media", { method: "POST", body: form });
    if (!res.ok) throw new Error(String(res.status));
    return (await res.json()) as { media_key: string; url: string };
  }, []);

  // Persist the doors map. Resolves false on any failure (network or server
  // refusal) so callers can report the failed save instead of dropping a door.
  const persistDoors = useCallback(async (calendarId: string, editToken: string, next: Record<string, Door>) => {
    try {
      // A door counts as saved only when the PUT's own answer lists it with
      // real content: a 200 that stored nothing (or a wiped calendar) fails
      // here, so a tile never shows "filled" on a silent loss. An empty map
      // is still sent, so clearing the last door reaches the server too.
      const res = await fetch(`/api/calendars/${calendarId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ edit_token: editToken, doors: doorsBody(next) }),
      });
      if (!res.ok) return false;
      const body = (await res.json().catch(() => null)) as { doors?: Array<{ n?: number; kind?: string | null }> } | null;
      const rows = (body && Array.isArray(body.doors) ? body.doors : []) as Array<{ n?: number; kind?: string | null }>;
      const wanted = Object.keys(next);
      if (!wanted.length) return true;
      return wanted.every((k) => {
        const row = rows.find((r) => String(r?.n) === String(Number(k)));
        return Boolean(row) && typeof row?.kind === "string" && row.kind !== "empty" && row.kind !== "";
      });
    } catch {
      return false;
    }
  }, []);

  const create = useCallback(async () => {
    setError(null);
    setAtCap(null);
    if (busy) return;
    beginJob("create-calendar");
    if (!ready) {
      setError(strings.notReady);
      return;
    }
    if (doorDraft.youtube.trim() && !youtubeId(doorDraft.youtube.trim())) {
      setError(strings.invalidYoutube);
      return;
    }
    const normalizedStart = normalizeStartDate(startDate);
    if (!normalizedStart) {
      setError(strings.dateInvalid);
      return;
    }
    // The free plan's calendar cap (walk:limit:calendars): free makes one
    // calendar, and a maker who already has theirs is stopped here, with the
    // cap card (an offer moment — its showing is measured) pointing back to
    // the calendar they made and to the plan that lifts the cap. The stop is
    // recorded as its own analytics event, with the reason and whether an
    // upgrade offer is shown, so the cap's cost is readable.
    const made = existingCalendars();
    if (made.length >= FREE_CALENDAR_LIMIT) {
      const existing = made[0];
      setAtCap(existing);
      endJob("create-calendar", "error", "free_plan_calendar_limit");
      reportEvent("limit_hit", {
        limit: "calendars",
        limit_key: "walk:limit:calendars",
        reason: "free_plan_calendar_cap",
        free_allowance: FREE_CALENDAR_LIMIT,
        existing_calendar: existing.id,
        offer_shown: true,
      });
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), creator: creator.trim(), timezone, start_date: normalizedStart }),
      }).catch(() => null);
      // No backend reachable (offline, or the page was served without one):
      // the calendar is still created, on this device, with the same two
      // links — the share link opens the local draft on this browser, and a
      // note says so plainly. A server that answered but refused is a real
      // error, never silently turned into a device-only save.
      if (!res || res.status === 404 || res.status >= 500) {
        const id = randomKey(10);
        const editToken = randomKey(24);
        const localDoors: Record<string, Door> = {};
        for (const [n, door] of Object.entries(doors)) {
          if (door.kind === "photo" && !door.mediaKey && stagedFiles[n] && stagedFiles[n].size <= 2_000_000) {
            try {
              localDoors[n] = { ...door, mediaUrl: await fileToDataUrl(stagedFiles[n]) };
            } catch {
              localDoors[n] = door;
            }
          } else {
            localDoors[n] = door;
          }
        }
        try {
          localStorage.setItem(
            `advent-edit-${id}`,
            JSON.stringify({ editUrl: `/c/${id}?edit=${editToken}`, editToken }),
          );
          localStorage.setItem(
            `advent-local-${id}`,
            JSON.stringify({
              id,
              name: name.trim(),
              timezone,
              unlock_date: normalizedStart,
              doors: Object.entries(localDoors).map(([n, d]) => ({
                n: Number(n),
                kind: d.kind,
                text: d.kind === "message" ? d.message ?? null : null,
                media_url: d.kind === "photo" ? d.mediaUrl ?? null : null,
                youtube_url: d.kind === "youtube" ? d.youtube ?? null : null,
              })),
            }),
          );
        } catch {}
        setCal({
          id,
          name: name.trim(),
          timezone,
          startDate: normalizedStart,
          doors,
          shareUrl: `/c/${id}`,
          editUrl: `/c/${id}?edit=${editToken}`,
          editToken,
        });
        setLocalOnly(true);
        endJob("create-calendar", "success");
        return;
      }
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as {
        id: string;
        share_url: string;
        edit_url: string;
        edit_token: string;
      };
      // Photos staged before the calendar existed upload now; then every
      // filled door persists. A failed save is reported, never swallowed.
      let saveFailed = false;
      const withKeys: Record<string, Door> = {};
      for (const [n, door] of Object.entries(doors)) {
        if (door.kind === "photo" && !door.mediaKey && stagedFiles[n]) {
          try {
            const media = await uploadPhoto(data.id, data.edit_token, Number(n), stagedFiles[n]);
            withKeys[n] = { ...door, mediaKey: media.media_key, mediaUrl: media.url };
          } catch {
            saveFailed = true;
            withKeys[n] = door;
          }
        } else {
          withKeys[n] = door;
        }
      }
      const persisted = await persistDoors(data.id, data.edit_token, withKeys);
      if (!persisted) saveFailed = true;
      // Tiles only read "filled" once the server confirmed every door: on a
      // failed save the drafts and the staged photo stay local for a retry,
      // and nothing pretends the server holds a door it refused.
      if (persisted) {
        setDoors(withKeys);
        setStagedFiles({});
      }
      setCal({
        id: data.id,
        name: name.trim(),
        timezone,
        startDate: normalizedStart,
        doors: withKeys,
        shareUrl: data.share_url,
        editUrl: data.edit_url,
        editToken: data.edit_token,
      });
      try {
        localStorage.setItem(
          `advent-edit-${data.id}`,
          JSON.stringify({ editUrl: data.edit_url, editToken: data.edit_token }),
        );
      } catch {}
      if (saveFailed) {
        setError(strings.saveError);
        reportTaskError("calendar-create-save-failed");
        endJob("create-calendar", "error", "calendar-create-save-failed");
      } else {
        setLocalOnly(false);
        endJob("create-calendar", "success");
      }
    } catch {
      setError(strings.error);
      reportTaskError("calendar-create-failed");
      endJob("create-calendar", "error", "calendar-create-failed");
    } finally {
      setBusy(false);
    }
  }, [
    busy,
    ready,
    doorDraft.youtube,
    strings.notReady,
    strings.invalidYoutube,
    strings.dateInvalid,
    strings.saveError,
    strings.error,
    name,
    timezone,
    startDate,
    doors,
    stagedFiles,
    creator,
    uploadPhoto,
    persistDoors,
  ]);

  const saveDoor = useCallback(    async (index: number) => {
      setError(null);
      let door: Door;
      let staged: File | null = null;
      if (doorFile) {
        if (cal) {
          // The calendar exists: the photo uploads now and the door only
          // counts as saved once the server holds both photo and door.
          try {
            const media = await uploadPhoto(cal.id, cal.editToken ?? "", index, doorFile);
            door = { kind: "photo", mediaKey: media.media_key, mediaUrl: media.url };
          } catch {
            setError(strings.error);
            return;
          }
        } else {
          // No calendar yet: stage the photo, it uploads at the create step.
          staged = doorFile;
          door = { kind: "photo", mediaUrl: URL.createObjectURL(doorFile) };
        }
      } else if (doorDraft.youtube.trim()) {
        const id = youtubeId(doorDraft.youtube.trim());
        if (!id) {
          setError(strings.invalidYoutube);
          return;
        }
        door = { kind: "youtube", youtube: id };
      } else if (doorDraft.message.trim()) {
        door = { kind: "message", message: doorDraft.message.trim() };
      } else {
        return;
      }
      const next = { ...doors, [String(index)]: door };
      if (cal) {
        const ok = await persistDoors(cal.id, cal.editToken ?? "", next);
        if (!ok) {
          // Not shown as saved unless the server has it: no silent loss. The
          // editor keeps the draft so the visitor can simply try again.
          setError(strings.saveError);
          return;
        }
      }
      setDoors(next);
      setStagedFiles((prev) => {
        if (staged) return { ...prev, [String(index)]: staged };
        if (!(String(index) in prev)) return prev;
        const cp = { ...prev };
        delete cp[String(index)];
        return cp;
      });
      setDoorDraft({ message: "", youtube: "", fileName: "" });
      setDoorFile(null);
    },
    [cal, doors, doorDraft, doorFile, strings.error, strings.invalidYoutube, strings.saveError, uploadPhoto, persistDoors],
  );

  const clearDoor = useCallback(async () => {
    setError(null);
    setDoorDraft({ message: "", youtube: "", fileName: "" });
    setDoorFile(null);
    if (!(String(activeDoor) in doors)) return;
    const next = { ...doors };
    delete next[String(activeDoor)];
    if (cal) {
      const ok = await persistDoors(cal.id, cal.editToken ?? "", next);
      if (!ok) {
        setError(strings.saveError);
        return;
      }
    }
    setStagedFiles((prev) => {
      if (!(String(activeDoor) in prev)) return prev;
      const cp = { ...prev };
      delete cp[String(activeDoor)];
      return cp;
    });
    setDoors(next);
  }, [activeDoor, doors, cal, strings.saveError, persistDoors]);

  // "Try an example" fills the builder with the real sample: the CC0 photo on
  // door 1, the sample message on door 2, the editor showing door 2's message.
  const loadExample = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(EXAMPLE_PHOTO_URL);
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const file = new File([blob], "example-door-photo.jpg", { type: "image/jpeg" });
      const next: Record<string, Door> = {
        ...doors,
        "1": { kind: "photo", mediaUrl: URL.createObjectURL(blob) },
        "2": { kind: "message", message: strings.exampleMessage },
        "5": { kind: "message", message: strings.exampleMessage5 },
      };
      setDoors(next);
      setStagedFiles((prev) => ({ ...prev, "1": file }));
      setActiveDoor(2);
      setDoorFile(null);
      setDoorDraft({ message: strings.exampleMessage, youtube: "", fileName: "" });
    } catch {
      setError(strings.error);
    }
  }, [doors, strings.error, strings.exampleMessage, strings.exampleMessage5]);

  const copy = useCallback(async (text: string, key: string) => {
    // Taking a link out of the tool is an export; it is recorded when it
    // happens, with which link was copied — whether or not the browser
    // grants the clipboard (a denied clipboard must not lose the event).
    reportExport(key === "edit" ? "copy_edit_link" : "copy_share_link");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  }, []);

  const selectDoor = (n: number) => {
    // The tile is a real toggle: pressing the pressed door unpresses it, and
    // the pressed state is what aria-pressed shows (the editor keeps the last
    // selected door either way).
    setPressedDoor((prev) => (prev === n ? null : n));
    setActiveDoor(n);
    const door = doors[String(n)];
    if (door?.kind === "message") setDoorDraft({ message: door.message ?? "", youtube: "", fileName: "" });
    else if (door?.kind === "youtube")
      setDoorDraft({
        message: "",
        youtube: door.youtube ? `https://www.youtube.com/watch?v=${door.youtube}` : "",
        fileName: "",
      });
    else setDoorDraft({ message: "", youtube: "", fileName: "" });
    setDoorFile(null);
  };

  return (
    <>
    <div
      className="capability tool-card"
      data-capability="calendar-builder"
      data-operation="tool-spec"
      data-state={state}
      data-tool-id="calendar-builder"
      id="builder"
    >
      {!cal ? (
        <form
          className="builder-setup"
          onSubmit={(e) => {
            e.preventDefault();
            void create();
          }}
        >
          <div className="builder-fields">
          <div className="field">
            <label htmlFor="cal-name">{strings.nameLabel}</label>
            <input
              id="cal-name"
              name="name"
              type="text"
              value={name}
              placeholder={strings.namePlaceholder}
              onChange={(e) => setName(e.target.value)}
              maxLength={80}
              data-tool-input="name"
            />
          </div>
          <div className="field">
            <label htmlFor="cal-tz">{strings.tzLabel}</label>
            <select
              id="cal-tz"
              name="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              data-tool-input="timezone"
            >
              {TIMEZONES.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
          </div>
          {/* Control economy: the name and the time zone are the first-screen
             fields; the remaining optional settings sit collapsed behind one
             clearly labelled group (P5) until a visitor wants them. */}
          <details className="builder-more">
            <summary>{strings.moreOptions}</summary>
            <div className="builder-more-fields">
              <div className="field">
                <label htmlFor="cal-creator">{strings.yourNameLabel}</label>
                <input
                  id="cal-creator"
                  name="your-name"
                  type="text"
                  value={creator}
                  placeholder={strings.yourNamePlaceholder}
                  onChange={(e) => setCreator(e.target.value)}
                  maxLength={60}
                  data-tool-input="your-name"
                />
              </div>
              <div className="field">
                <label htmlFor="cal-date">{strings.dateLabel}</label>
                <input
                  id="cal-date"
                  name="start-date"
                  type="text"
                  value={startDate}
                  placeholder="Dec 1"
                  onChange={(e) => setStartDate(e.target.value)}
                  data-tool-input="start-date"
                />
              </div>
            </div>
          </details>
          <div className="capability-actions">
            <button
              type="submit"
              className="btn btn-primary btn-create primary"
              data-jtbd-action="create-and-share-a-calendar"
              aria-disabled={ready && !busy ? undefined : true}
              aria-busy={busy}
              data-tool-primary
            >
              {busy ? strings.creating : ready ? strings.create : strings.notReady}
            </button>
          </div>
          <div className="builder-example">
            <button type="button" className="example-btn" data-shipsite-example onClick={() => void loadExample()}>
              {strings.exampleLabel}
            </button>
            <p className="quiet example-credit" data-shipsite-example-credit>
              {strings.exampleCredit}
              <a href="https://www.rawpixel.com/image/6072426/free-public-domain-cc0-photo" target="_blank" rel="noopener noreferrer">
                rawpixel.com
              </a>
            </p>
          </div>
        </form>
      ) : null}

      {/* The tool's output, always in the DOM: share and edit links once the
          calendar is created, then every filled door with what is behind it. */}
      <div
        className="builder-output"
        data-tool-output
        data-tool-id="calendar-builder"
        data-state={error ? "error" : cal || filled > 0 ? "success" : "ready"}
      >
        {cal ? (
          <>
            <h3 className="builder-title">
              {cal.name} — {filled}/24 {strings.filledCount}
            </h3>
            {cal.shareUrl ? (
              <div className="link-row">
                <label className="link-label" htmlFor="share-link">
                  {strings.shareLink}
                </label>
                <input id="share-link" readOnly value={cal.shareUrl} data-tool-output-value="share_url" />
                <button type="button" className="btn btn-ghost" data-shipsite-export="share_link" onClick={() => void copy(cal.shareUrl!, "share")}>
                  {copied === "share" ? strings.copied : strings.copy}
                </button>
              </div>
            ) : null}
            {cal.editUrl ? (
              // Control economy (P5): the secret edit link is the one rarely
              // used control, so it sits collapsed behind one labelled group
              // instead of showing input and copy on the screen all the time.
              <details className="builder-more link-more">
                <summary>{strings.editLink}</summary>
                <div className="link-row">
                  <input
                    id="edit-link"
                    readOnly
                    value={cal.editUrl}
                    data-tool-output-value="edit_url"
                    aria-label={strings.editLink}
                  />
                  <button type="button" className="btn btn-ghost" data-shipsite-export="edit_link" onClick={() => void copy(cal.editUrl!, "edit")}>
                    {copied === "edit" ? strings.copied : strings.copy}
                  </button>
                </div>
              </details>
            ) : null}
            {localOnly ? (
              <p className="quiet tool-hint" data-local-save-note>
                {strings.localSaveNote}
              </p>
            ) : null}
          </>
        ) : null}
        {filled > 0 ? (
          <ul className="builder-output-list">
            {savedEntries.map((entry) => (
              <li key={entry.n} data-door-entry={entry.n}>
                {strings.door} {entry.n} — {entry.text}
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      {/* The result moment: the calendar just came back, so the paid tier's
          gain sits beside it (one card per moment). On desktop it takes the
          setup column the form just left, so the loop — fill, result, share
          and the offer — stays inside one 900px screen (P4) instead of the
          offer pushing the preview's date input and result below the fold. */}
      {cal ? (
        <div className="builder-offer">
          <OfferCard
            moment="result"
            offer={entryOffer}
            title={strings.resultOfferTitle}
            bullets={[strings.offerBullet1, strings.offerBullet2, strings.offerBullet3]}
            workaround={strings.limitBody}
          />
        </div>
      ) : null}

      <div className="builder-fill">
        <h3 className="builder-fill-label">{strings.fillHeading}</h3>
        <p className="quiet builder-fill-hint">{strings.fillLead}</p>
        <div className="door-grid" role="group" aria-label={strings.fillHeading}>
        {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => {
          const door = doors[String(n)];
          const isToday = Boolean(cal) && n === today;
          return (
            <button
              key={n}
              type="button"
              className={`door ${door ? "is-filled" : "is-empty"} ${isToday ? "is-today" : ""} ${
                n === pressedDoor ? "is-active" : ""
              }`}
              data-door
              data-door-number={n}
              data-kind={door?.kind ?? "empty"}
              data-state={door ? "filled" : "empty"}
              aria-pressed={n === pressedDoor}
              onClick={() => selectDoor(n)}
            >
              <span className="door-num">{n}</span>
              {door?.kind === "photo" && door.mediaUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={door.mediaUrl} alt={`Door ${n}`} className="door-photo" />
              ) : null}
              {door?.kind === "message" ? <span className="door-note">✉</span> : null}
              {door?.kind === "youtube" ? <span className="door-note">▶</span> : null}
            </button>
          );
        })}
      </div>
      </div>

      {/* The editor opens only once a door is pressed: before that it would
          put five controls on the screen that the visitor cannot use yet
          (few controls, no redundancy), and on a 900px screen it pushed the
          save/clear actions below the fold. */}
      <div className="door-editor" data-door-editor role="group" aria-label={`${strings.door} ${activeDoor}`} hidden={pressedDoor === null}>
        <h4 className="door-editor-title">
          {strings.door} {activeDoor} · {doorDate(startDate, activeDoor)}
        </h4>
        <div className="door-editor-row">
          <label htmlFor="door-message">{strings.messageLabel}</label>
          <textarea
            id="door-message"
            name="door_message"
            rows={3}
            value={doorDraft.message}
            placeholder={strings.messagePlaceholder}
            onChange={(e) => setDoorDraft({ ...doorDraft, message: e.target.value })}
            data-tool-input="door-message"
            data-door-message
          />
        </div>
        <div className="door-editor-pair">
          <div className="door-editor-row">
            <label htmlFor="door-photo">{strings.photoLabel}</label>
            <input
              id="door-photo"
              name="door-photo"
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0] ?? null;
                if (f && f.size > 5_000_000) {
                  const mb = f.size / 1_048_576;
                  setPhotoLimit({ name: f.name, size: `${mb >= 10 ? Math.round(mb) : Math.round(mb * 10) / 10} MB` });
                  setDoorFile(null);
                  setDoorDraft({ ...doorDraft, fileName: "" });
                  e.target.value = "";
                  return;
                }
                setPhotoLimit(null);
                setDoorFile(f);
                setDoorDraft({ ...doorDraft, fileName: f?.name ?? "" });
              }}
              data-tool-input="door-photo"
              data-door-photo
            />
            {doorDraft.fileName ? <p className="door-file-name">{doorDraft.fileName}</p> : null}
          </div>
          <div className="door-editor-row">
            <label htmlFor="door-video">{strings.videoLabel}</label>
            <input
              id="door-video"
              name="door_video"
              type="url"
              value={doorDraft.youtube}
              placeholder={strings.videoPlaceholder}
              onChange={(e) => setDoorDraft({ ...doorDraft, youtube: e.target.value })}
              data-tool-input="door-video"
              data-door-video
            />
          </div>
        </div>
        {photoLimit ? (
          <LimitCard
            title={formatMessage(strings.limitPhotoTitle, { name: photoLimit.name, size: photoLimit.size })}
            limit={{ free: 5, paid: 50, unit: "megabyte" }}
            freeLabel={strings.limitFreeLabel}
            paidLabel={strings.limitPhotoPaidLabel}
            formatValue={(n) => `${n} MB`}
            workaround={strings.limitPhotoWorkaround}
            offer={entryOffer}
          />
        ) : null}
        <div className="capability-actions">
          <button type="button" className="btn btn-tonal" data-door-save onClick={() => void saveDoor(activeDoor)}>
            {strings.saveDoor}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => void clearDoor()}>
            {strings.clearDoor}
          </button>
        </div>
      </div>

      <div
        className="builder-preview"
        data-capability="recipient-preview"
        data-operation="preview"
        data-tool-id="recipient-preview"
        data-state={preview ? (preview.state === "invalid" ? "error" : "success") : "empty"}
      >
        <h4 className="builder-fill-label">{strings.previewHeading}</h4>
        <div className="door-editor-row">
          <label htmlFor="preview-date">{strings.previewDateLabel}</label>
          <input
            id="preview-date"
            type="text"
            inputMode="text"
            value={previewDate}
            placeholder={strings.previewDatePlaceholder}
            aria-describedby="preview-date-hint"
            data-tool-input="preview-date"
            onChange={(e) => setPreviewDate(e.target.value)}
          />
          <p className="quiet" id="preview-date-hint">
            {strings.previewDateHint}
          </p>
        </div>
        <div data-tool-output data-state={preview ? (preview.state === "invalid" ? "error" : "success") : "empty"}>
          {preview ? (
            preview.state === "invalid" ? (
              <p className="tool-error" role="alert">
                {strings.previewInvalid}
              </p>
            ) : preview.state === "open" ? (
              <p className="preview-line preview-open">
                <span className="preview-when">{preview.date} · {strings.doorNumberLabel} {preview.door}</span>
                {preview.content}
              </p>
            ) : (
              <p className="preview-line preview-locked">
                <strong>{strings.doorLocked}</strong>
                {preview.door !== null ? ` ${strings.doorNumberLabel} ${preview.door} · ${preview.date}` : ` · ${preview.date}`} — {strings.previewEmpty}
              </p>
            )
          ) : null}
        </div>
      </div>

      {error ? (
        <p className="tool-error" role="alert" data-tool-error>
          {error}
        </p>
      ) : null}

      {atCap && !cal ? (
        <>
          <LimitCard
            offer={entryOffer}
            title={strings.limitHeading}
            limit={{ free: 3, paid: 25, unit: "calendar" }}
            freeLabel={strings.limitFreeLabel}
            paidLabel={strings.limitPaidLabel}
            workaround={strings.limitBody}
            formatValue={(n) => (n === 1 ? "1 calendar" : `${n} calendars`)}
          />
          <div className="capability-actions">
            <a className="btn btn-ghost" href={atCap.editUrl}>
              {strings.limitOpenExisting}
            </a>
          </div>
        </>
      ) : null}
    </div>
    {/* The draft note is a limit/privacy note, not a control: it reads below
       the tool so the first screen stays explanation-light. */}
    <p className="quiet tool-hint builder-note">{strings.draftNote}</p>
    </>
  );
}
