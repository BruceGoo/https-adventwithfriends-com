"use client";

// Advent calendar builder (tool spec advent-builder, execution "server").
// The visitor names the calendar, picks the time zone and first-door date and
// creates it; the 24 doors open in place for filling (message, photo or
// public YouTube link). Saving posts to this site's own Worker
// (/api/calendars) and returns one share link and one secret edit link.
import { useCallback, useMemo, useState } from "react";
import type { UiStrings } from "@/lib/ui-strings";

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

const TIMEZONES = [
  { value: "Europe/London", label: "UK & Ireland (GMT)" },
  { value: "Europe/Berlin", label: "Central Europe (CET)" },
  { value: "America/New_York", label: "US East (New York)" },
  { value: "America/Los_Angeles", label: "US West (Los Angeles)" },
  { value: "Asia/Shanghai", label: "China (Beijing)" },
  { value: "Australia/Sydney", label: "Australia (Sydney)" },
];

function defaultStartDate(): string {
  const now = new Date();
  const candidate = new Date(Date.UTC(now.getFullYear(), 11, 1));
  if (now.getTime() > candidate.getTime() + 86400000) return `${now.getFullYear() + 1}-12-01`;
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
  const d = new Date(start.getTime() + (index - 1) * 86400000);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export default function AdventBuilder({
  strings,
  initial,
}: {
  strings: UiStrings;
  initial?: Partial<Calendar>;
}) {
  const [name, setName] = useState(initial?.name ?? "For Anna");
  const [timezone, setTimezone] = useState(initial?.timezone ?? "Europe/Berlin");
  const [startDate, setStartDate] = useState(initial?.startDate ?? defaultStartDate());
  const [cal, setCal] = useState<Calendar | null>(initial?.id ? (initial as Calendar) : null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDoor, setActiveDoor] = useState(1);
  const [copied, setCopied] = useState<string | null>(null);
  const [doorDraft, setDoorDraft] = useState({ message: "", youtube: "", fileName: "" });
  const [doorFile, setDoorFile] = useState<File | null>(null);

  const ready = name.trim().length > 0;
  const filled = useMemo(() => (cal ? Object.keys(cal.doors).length : 0), [cal]);
  const today = cal ? todayDoorIndex(cal.startDate, cal.timezone) : 0;
  const state = error ? "error" : cal ? "success" : "ready";

  const create = useCallback(async () => {
    setError(null);
    if (!ready || busy) return;
    if (doorDraft.youtube.trim() && !youtubeId(doorDraft.youtube.trim())) {
      setError(strings.invalidYoutube);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/calendars", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), timezone, start_date: startDate }),
      });
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as {
        id: string;
        share_url: string;
        edit_url: string;
        edit_token: string;
      };
      setCal({
        id: data.id,
        name: name.trim(),
        timezone,
        startDate,
        doors: {},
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
    } catch {
      setError(strings.error);
    } finally {
      setBusy(false);
    }
  }, [ready, busy, doorDraft.youtube, strings.invalidYoutube, strings.error, name, timezone, startDate]);

  const saveDoor = useCallback(
    async (index: number) => {
      if (!cal) return;
      setError(null);
      const door: Door = { kind: "message" };
      try {
        if (doorFile) {
          door.kind = "photo";
          const form = new FormData();
          form.set("calendar_id", cal.id);
          form.set("edit_token", cal.editToken ?? "");
          form.set("door", String(index));
          form.set("kind", "photo");
          form.set("file", doorFile);
          const res = await fetch("/api/media", { method: "POST", body: form });
          if (!res.ok) throw new Error(String(res.status));
          const data = (await res.json()) as { media_key: string; url: string };
          door.mediaKey = data.media_key;
          door.mediaUrl = data.url;
        } else if (doorDraft.youtube.trim()) {
          const id = youtubeId(doorDraft.youtube.trim());
          if (!id) {
            setError(strings.invalidYoutube);
            return;
          }
          door.kind = "youtube";
          door.youtube = id;
        } else if (doorDraft.message.trim()) {
          door.kind = "message";
          door.message = doorDraft.message.trim();
        } else {
          return;
        }
      } catch {
        setError(strings.error);
        return;
      }
      const doors = { ...cal.doors, [String(index)]: door };
      setCal({ ...cal, doors });
      setDoorDraft({ message: "", youtube: "", fileName: "" });
      setDoorFile(null);
      try {
        await fetch(`/api/calendars/${cal.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ edit_token: cal.editToken, doors }),
        });
      } catch {
        setError(strings.error);
      }
    },
    [cal, doorDraft, doorFile, strings.error, strings.invalidYoutube],
  );

  const copy = useCallback(async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  }, []);

  const selectDoor = (n: number) => {
    setActiveDoor(n);
    setDoorDraft({ message: "", youtube: "", fileName: "" });
    setDoorFile(null);
  };

  return (
    <div
      className="capability tool-card"
      data-capability="advent-builder"
      data-operation="tool-spec"
      data-state={state}
      data-tool-id="advent-builder"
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
          <div className="builder-setup-row">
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
            <div className="field">
              <label htmlFor="cal-date">{strings.dateLabel}</label>
              <input
                id="cal-date"
                name="unlock-date"
                type="text"
                value={startDate}
                placeholder="Dec 1"
                onChange={(e) => setStartDate(e.target.value)}
                data-tool-input="unlock-date"
              />
            </div>
          </div>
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
          <p className="quiet tool-hint">{strings.fillLead}</p>
        </form>
      ) : (
        <div className="builder-fill">
          <div
            className="capability-actions"
            data-tool-output
            data-tool-id="advent-builder"
            data-state="success"
          >
            <h3 className="builder-title">
              {cal.name} — {filled}/24 {strings.filledCount}
            </h3>
            {cal.shareUrl ? (
              <div className="link-row">
                <label className="link-label" htmlFor="share-link">
                  {strings.shareLink}
                </label>
                <input id="share-link" readOnly value={cal.shareUrl} data-tool-output-value="share_url" />
                <button type="button" className="btn btn-ghost" onClick={() => void copy(cal.shareUrl!, "share")}>
                  {copied === "share" ? strings.copied : strings.copy}
                </button>
                <a className="btn btn-ghost" href={cal.shareUrl}>
                  {strings.open}
                </a>
              </div>
            ) : null}
            {cal.editUrl ? (
              <div className="link-row">
                <label className="link-label" htmlFor="edit-link">
                  {strings.editLink}
                </label>
                <input id="edit-link" readOnly value={cal.editUrl} data-tool-output-value="edit_url" />
                <button type="button" className="btn btn-ghost" onClick={() => void copy(cal.editUrl!, "edit")}>
                  {copied === "edit" ? strings.copied : strings.copy}
                </button>
              </div>
            ) : null}
          </div>

          <div className="door-grid" role="group" aria-label={strings.fillHeading}>
            {Array.from({ length: 24 }, (_, i) => i + 1).map((n) => {
              const door = cal.doors[String(n)];
              const isToday = n === today;
              return (
                <button
                  key={n}
                  type="button"
                  className={`door ${door ? "is-filled" : "is-empty"} ${isToday ? "today" : ""} ${
                    n === activeDoor ? "is-active" : ""
                  }`}
                  data-door
                  data-door-number={n}
                  data-kind={door?.kind ?? "empty"}
                  data-state={door ? "filled" : "empty"}
                  aria-pressed={n === activeDoor}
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

          <div className="door-editor" data-door-editor role="group" aria-label={`${strings.door} ${activeDoor}`}>
            <h4 className="door-editor-title">
              {strings.door} {activeDoor} · {doorDate(cal.startDate, activeDoor)}
            </h4>
            <div className="field">
              <label htmlFor="door-message">{strings.messageLabel}</label>
              <textarea
                id="door-message"
                name="door-message"
                data-door-message
                data-tool-input="door-message"
                rows={3}
                placeholder={strings.messagePlaceholder}
                value={doorDraft.message}
                onChange={(e) => setDoorDraft({ ...doorDraft, message: e.target.value })}
              />
            </div>
            <div className="door-editor-row">
              <div className="field">
                <label htmlFor="door-photo-input">{strings.photoLabel}</label>
                <input
                  id="door-photo-input"
                  name="door_photo"
                  type="file"
                  accept="image/*"
                  data-tool-input="door-photo"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setDoorFile(f);
                    setDoorDraft({ ...doorDraft, fileName: f ? f.name : "" });
                  }}
                />
                {doorDraft.fileName ? <p className="quiet door-file-name">{doorDraft.fileName}</p> : null}
              </div>
              <div className="field">
                <label htmlFor="door-video">{strings.videoLabel}</label>
                <input
                  id="door-video"
                  name="door-video"
                  type="url"
                  placeholder={strings.videoPlaceholder}
                  value={doorDraft.youtube}
                  data-tool-input="door-video"
                  onChange={(e) => setDoorDraft({ ...doorDraft, youtube: e.target.value })}
                />
              </div>
            </div>
            <div className="capability-actions">
              <button type="button" className="btn btn-primary primary" data-door-save onClick={() => void saveDoor(activeDoor)}>
                {strings.saveDoor}
              </button>
            </div>
          </div>
        </div>
      )}
      {error ? (
        <p className="tool-error" role="alert" data-tool-error>
          {error}
        </p>
      ) : null}
    </div>
  );
}
