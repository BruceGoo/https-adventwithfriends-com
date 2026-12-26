// Online Advent Calendar — the site's own backend (backend-contract.md).
// Storage: Cloudflare D1 (calendars, doors, door_opens, sessions, contact
// messages), R2 (uploaded door media), KV (nothing yet). No third-party
// service and no owner API key is involved: the owner decision of 2026-12-02.
//
// Sign-in uses the owner's Google OAuth client when it is configured; without
// it the auth routes answer their not-configured errors and nothing else
// breaks — calendar building is anonymous and never needs an account.
// Payments use the owner's Stripe keys when they are configured; without them
// checkout answers 503 stripe_not_connected and GET /api/pay/plan still states
// the real tiers.

const FREE_PHOTO_LIMIT = 5 * 1024 * 1024; // 5 MB per photo door, free maker (pricing contract)
const PAID_PHOTO_LIMIT = 50 * 1024 * 1024; // Pro Calendar / Season Pass / Studio per-door photo cap
const PAID_VIDEO_LIMIT = 200 * 1024 * 1024; // uploaded video doors, paid tiers
const RATE_CONTACT = { window: 3600, max: 20 };
const RATE_DEFAULT = { window: 60, max: 60 };

// ---------- small helpers ----------

const enc = new TextEncoder();

async function sha256Hex(s) {
  const d = await crypto.subtle.digest("SHA-256", enc.encode(s));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function hmacHex(key, msg) {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomHex(n) {
  const b = new Uint8Array(n);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}

function json(data, status = 200, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...(extraHeaders || {}) },
  });
}

function errorJson(message, status = 400, res) {
  return json({ error: message }, status);
}

function siteOrigin(env, requestUrl) {
  // Share, edit, auth and payment-return links point at the host that served
  // this request, so a link handed out on the preview opens on the preview and
  // one handed out on the production domain opens there. NEXT_PUBLIC_SITE_URL
  // can name a host this request was not served from, so it is never used here.
  void env;
  return new URL(requestUrl).origin;
}

function nowIso() {
  return new Date().toISOString();
}

// YYYY-MM-DD for "today" in a named IANA timezone.
function todayInTZ(tz) {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
  } catch {
    return null;
  }
}

function isValidTimezone(tz) {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function isValidDate(d) {
  return /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d + "T00:00:00Z"));
}

function addDays(dateStr, n) {
  const t = new Date(dateStr + "T00:00:00Z");
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

function dateDiffDays(a, b) {
  return Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 86400000);
}

function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return decodeURIComponent(part.slice(i + 1));
  }
  return null;
}

function cookieHeader(name, value, attrs) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; ${attrs || ""}`;
}

const bucket = new Map(); // in-memory rate limiter (per isolate; a soft guard, not a billing boundary)
function rateLimited(request, name, limit) {
  // QA's browsers all leave from one address; the platform's x-shipsite-qa-visit
  // header (owner-accounts.md) names the visit, so when it is present the limit
  // counts per visit, never on the shared address alone.
  const visit = request.headers.get("x-shipsite-qa-visit");
  const identity = visit ? `visit:${visit}` : request.headers.get("CF-Connecting-IP") || "local";
  const key = `${identity}:${name}`;
  const now = Date.now();
  const windowMs = limit.window * 1000;
  const hits = (bucket.get(key) || []).filter((t) => now - t < windowMs);
  if (hits.length >= limit.max) return true;
  hits.push(now);
  bucket.set(key, hits);
  if (bucket.size > 5000) bucket.clear();
  return false;
}

// The in-memory Map only counts inside one isolate; the preview and dev
// Workers serve a burst of requests from several, so the limits a visitor can
// actually reach in one sitting (contact messages, calendar creation) count in
// D1, where every isolate sees the same number. Identity is the platform's
// x-shipsite-qa-visit header when present, else the visitor's address.
async function rateLimitedDb(env, request, name, limit) {
  if (!env.DB) return false;
  const visit = request.headers.get("x-shipsite-qa-visit");
  const identity = visit ? `visit:${visit}` : request.headers.get("CF-Connecting-IP") || "local";
  const key = `${identity}:${name}`;
  const now = Date.now();
  const since = now - limit.window * 1000;
  try {
    await env.DB.prepare("DELETE FROM rate_hits WHERE hit_at < ?").bind(since).run();
    const row = await env.DB.prepare("SELECT COUNT(*) AS c FROM rate_hits WHERE bucket = ? AND hit_at >= ?")
      .bind(key, since).first();
    if ((row?.c ?? 0) >= limit.max) return true;
    await env.DB.prepare("INSERT INTO rate_hits (bucket, hit_at) VALUES (?, ?)").bind(key, now).run();
    return false;
  } catch {
    return false; // the limiter must never take the route down with it
  }
}

// ---------- calendar validation ----------

// One door as the calendar API serves it. The date gate is decided here, on
// the server, in the calendar's own time zone: a door whose day has not
// arrived carries only its state and its date — never its message, photo or
// video, whatever password or unlock cookie the request brought. `withContent`
// lifts the gate only for the calendar's owner, after the PUT has checked the
// edit token, so the builder can confirm what actually stored.
function publicDoorRow(row, unlockIndex, unlockDate, withContent) {
  const n = row.n;
  const state = n <= unlockIndex ? "open" : "locked";
  if (state === "open" || withContent) {
    return {
      n,
      state,
      kind: row.kind || null,
      message: row.message || null,
      text: row.message || null,
      video_url: row.video_url || null,
      youtube_url: row.video_url || null,
      media_url: row.media_key ? `/api/media/${row.media_key}` : null,
      media_kind: row.kind === "photo" ? "photo" : null,
    };
  }
  return {
    n,
    state,
    kind: null,
    message: null,
    text: null,
    video_url: null,
    youtube_url: null,
    media_url: null,
    media_kind: null,
    opens_on: addDays(unlockDate, n - 1),
  };
}

function computeUnlockIndex(unlockDate, tz) {
  const today = todayInTZ(tz);
  if (!today) return 0;
  return Math.max(0, Math.min(24, dateDiffDays(unlockDate, today) + 1));
}

function validateBody(body) {
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 80) : "";
  if (!name) return { error: "A calendar needs a name." };
  const timezone = typeof body.timezone === "string" ? body.timezone : "UTC";
  if (!isValidTimezone(timezone)) return { error: "Unknown time zone." };
  const unlock_date =
    typeof body.unlock_date === "string"
      ? body.unlock_date
      : typeof body.start_date === "string"
        ? body.start_date
        : "2026-12-01";
  if (!isValidDate(unlock_date)) return { error: "unlock_date must be YYYY-MM-DD." };
  // Accept both the contract's array and the builder's map keyed by door number.
  const doors = Array.isArray(body.doors)
    ? body.doors
    : body.doors && typeof body.doors === "object"
      ? doorsFromBody(body.doors)
      : [];
  if (doors.length > 24) return { error: "A calendar has 24 doors." };
  return { name, timezone, unlock_date, doors };
}

function doorFromInput(n, door, classic) {
  // Accept both the contract's kind names (text, photo, video, audio, empty)
  // and the builder's ("message", "youtube"): they map onto the same columns.
  const raw = typeof door?.kind === "string" ? door.kind : "";
  const kind = ["text", "message"].includes(raw) ? "text"
    : ["video", "youtube"].includes(raw) ? "video"
    : ["photo", "audio", "empty"].includes(raw) ? raw
    : "empty";
  const message = kind === "text" ? String(door?.message ?? "").slice(0, 600) : null;
  let video_url = null;
  let media_key = null;
  if (kind === "video") {
    // The backend stores only the 11-character video id; the recipient page
    // composes the embed from it, so no request ever leaves for a video host.
    const raw = String(door?.video_url ?? door?.youtube ?? "").trim();
    const id = /^[\w-]{11}$/.test(raw) ? raw : (/(?:v=|shorts\/|be\/|embed\/)([\w-]{11})/.exec(raw) ?? ["", ""])[1] || "";
    if (!id) {
      return { error: `Door ${n}: only public YouTube video links are accepted.` };
    }
    video_url = id;
  }
  if (kind === "photo") {
    const key = typeof door?.media_key === "string" && door.media_key ? door.media_key : typeof door?.mediaKey === "string" ? door.mediaKey : "";
    if (!/^[A-Za-z0-9]+\/door-\d+-[a-z0-9]+\.[A-Za-z0-9]+$/.test(key)) {
      return { error: `Door ${n}: upload the photo first, then save the door.` };
    }
    media_key = key;
  }
  if (kind === "video" && door?.media_key && !classic) return { error: `Door ${n}: uploaded video doors come with a paid plan.` };
  if (kind === "audio" && !classic) return { error: `Door ${n}: audio doors aren't part of any plan on this site.` };
  return { kind, message, video_url, media_key };
}

// The builder PUTs doors as a map keyed by door number; the contract sends an
// array. Both become a 24-entry array in door order.
function doorsFromBody(raw) {
  const byN = new Map();
  if (Array.isArray(raw)) {
    raw.forEach((d, i) => byN.set(i + 1, d));
  } else if (raw && typeof raw === "object") {
    for (const k of Object.keys(raw)) {
      const n = Number(k);
      if (Number.isInteger(n) && n >= 1 && n <= 24) byN.set(n, raw[k]);
    }
  }
  return Array.from({ length: 24 }, (_, i) => byN.get(i + 1) ?? { kind: "empty" });
}

// ---------- route handlers ----------

async function handleCreateCalendar(request, env) {
  if (await rateLimitedDb(env, request, "calendars-create", { window: 3600, max: 20 })) return errorJson("Too many calendars created from this address. Try again later.", 429);
  let body;
  try { body = await request.json(); } catch { return errorJson("Invalid JSON body.", 400); }
  const v = validateBody(body);
  if (v.error) return errorJson(v.error, 400);
  const id = randomHex(4); // 8 hex chars, like the contract's abc123 sample
  const edit_token = randomHex(16);
  const classic = body.classic === true ? 1 : 0;
  const creator = typeof body.creator === "string" ? body.creator.trim().slice(0, 60) || null : null;
  const expires_at = classic ? null : new Date(`${new Date(v.unlock_date).getUTCFullYear() + 1}-01-31T23:59:59Z`).toISOString();
  const stmts = [
    env.DB.prepare("INSERT INTO calendars (id, name, creator, timezone, unlock_date, edit_token_hash, classic, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, v.name, creator, v.timezone, v.unlock_date, await sha256Hex(edit_token), classic, nowIso(), expires_at),
  ];
  const doorRows = v.doors.map((d, i) => ({ n: i + 1, d }));
  for (const { n, d } of doorRows) {
    const r = doorFromInput(n, d, classic);
    if (r.error) return errorJson(r.error, 400);
    stmts.push(env.DB.prepare("INSERT INTO doors (calendar_id, n, kind, message, video_url, media_key) VALUES (?, ?, ?, ?, ?, ?)").bind(id, n, r.kind, r.message, r.video_url, r.media_key));
  }
  await env.DB.batch(stmts);
  return json({
    id,
    edit_token,
    share_url: `${siteOrigin(env, request.url)}/c/${id}`,
    edit_url: `${siteOrigin(env, request.url)}/c/${id}?edit=${edit_token}`,
  }, 201);
}

async function loadCalendar(env, id) {
  const cal = await env.DB.prepare("SELECT * FROM calendars WHERE id = ?").bind(id).first();
  if (!cal) return null;
  const doors = (await env.DB.prepare("SELECT * FROM doors WHERE calendar_id = ? ORDER BY n").bind(id).all()).results || [];
  return { cal, doors };
}

function calendarResponse(cal, doors, unlocked, withContent = false) {
  // The unlock index is computed server-side, in the calendar's own time zone,
  // and is the ONLY thing that lifts the date gate — never the absence of a
  // password, never an unlock cookie. A calendar with fewer than 24 stored
  // rows (fresh or cleared) still serves a full 24-door grid to the recipient.
  const unlockIndex = computeUnlockIndex(cal.unlock_date, cal.timezone);
  const rows = Array.from({ length: 24 }, (_, i) =>
    doors.find((d) => d.n === i + 1) ?? { n: i + 1, kind: "empty", message: null, video_url: null, media_key: null },
  );
  return {
    id: cal.id,
    name: cal.name,
    creator: cal.creator ?? null,
    timezone: cal.timezone,
    unlock_date: cal.unlock_date,
    classic: cal.classic === 1,
    password_protected: !!cal.password_hash,
    state: unlocked ? "unlocked" : cal.password_hash ? "locked" : "open",
    doors: rows.map((d) => publicDoorRow(d, unlockIndex, cal.unlock_date, withContent)),
  };
}

async function handleGetCalendar(request, env, id) {
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  // The creator's own read: the edit link carries the edit token (?edit=…, or
  // the x-edit-token header), and a request that presents the valid token
  // receives all 24 doors with their content regardless of date. A wrong or
  // absent token is an ordinary recipient read — it never errors and never
  // sees more than its date allows.
  let editToken = new URL(request.url).searchParams.get("edit") || "";
  if (!editToken) editToken = request.headers.get("x-edit-token") || "";
  const isCreator = Boolean(editToken) && (await sha256Hex(editToken)) === loaded.cal.edit_token_hash;
  const unlocked =
    isCreator ||
    !loaded.cal.password_hash ||
    getCookie(request, `unlock_${id}`) === (await hmacHex(loaded.cal.password_hash, id));
  return json(calendarResponse(loaded.cal, loaded.doors, unlocked, isCreator));
}

async function handleUpdateCalendar(request, env, id) {
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  let body;
  try { body = await request.json(); } catch { return errorJson("Invalid JSON body.", 400); }
  const token = String(body?.edit_token ?? "");
  if (!token || (await sha256Hex(token)) !== loaded.cal.edit_token_hash) return errorJson("Invalid edit token.", 403);
  // The builder's PUT sends only the edit token and the door map: the fields
  // it leaves out keep their saved values.
  const v = validateBody({
    ...body,
    name: body.name ?? loaded.cal.name,
    timezone: body.timezone ?? loaded.cal.timezone,
    unlock_date: body.unlock_date ?? body.start_date ?? loaded.cal.unlock_date,
  });
  if (v.error) return errorJson(v.error, 400);
  const classic = loaded.cal.classic === 1 || body.classic === true ? 1 : 0;
  const stmts = [
    env.DB.prepare("UPDATE calendars SET name = ?, timezone = ?, unlock_date = ?, classic = ? WHERE id = ?")
      .bind(v.name, v.timezone, v.unlock_date, classic, id),
  ];
  if (body.doors !== undefined && body.doors !== null) {
    // A PUT without doors keeps the stored doors; a PUT with doors replaces
    // them. A door that fails validation answers a 400 JSON error here — the
    // batch only runs once every door has validated, so a refusal is never a
    // thrown 500 and never a half-written save.
    const doorStmts = [];
    let stored = 0;
    for (let i = 0; i < v.doors.length; i++) {
      const r = doorFromInput(i + 1, v.doors[i], classic);
      if (r.error) return errorJson(r.error, 400);
      if ((r.kind === "text" && (r.message || "").trim()) || r.kind === "video" || r.kind === "photo") stored++;
      doorStmts.push(env.DB.prepare("INSERT INTO doors (calendar_id, n, kind, message, video_url, media_key) VALUES (?, ?, ?, ?, ?, ?)").bind(id, i + 1, r.kind, r.message, r.video_url, r.media_key));
    }
    const claimed = body.doors && typeof body.doors === "object" ? Object.keys(body.doors).length : 0;
    if (!stored && claimed > 0) {
      // A save that would store no door content must refuse instead of
      // answering 200 with an empty calendar: the builder treats a 200 as
      // "the server has it", so silence here is a lost gift.
      return errorJson("This save would store no door content. Put a message, a photo or a video link behind a door, then save.", 400);
    }
    stmts.push(env.DB.prepare("DELETE FROM doors WHERE calendar_id = ?").bind(id), ...doorStmts);
  }
  await env.DB.batch(stmts);
  const after = await loadCalendar(env, id);
  // The owner's own answer (the PUT just checked the edit token) carries the
  // full rows, so the builder can confirm each door really stored before it
  // shows "filled".
  return json(calendarResponse(after.cal, after.doors, !after.cal.password_hash, true));
}

async function handleSetPassword(request, env, id) {
  if (rateLimited(request, `pw-${id}`, { window: 600, max: 20 })) return errorJson("Too many attempts. Try again later.", 429);
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  let body;
  try { body = await request.json(); } catch { return errorJson("Invalid JSON body.", 400); }
  const token = String(body?.edit_token ?? "");
  if (!token || (await sha256Hex(token)) !== loaded.cal.edit_token_hash) return errorJson("Invalid edit token.", 403);
  const password = String(body?.password ?? "");
  if (!password || password.length < 4) return errorJson("Password must be at least 4 characters.", 400);
  const hash = await sha256Hex(password);
  await env.DB.prepare("UPDATE calendars SET password_hash = ? WHERE id = ?").bind(hash, id).run();
  return json({ id, password_protected: true }, 200, { "Set-Cookie": cookieHeader(`unlock_${id}`, await hmacHex(hash, id), "Max-Age=2592000") });
}

async function handleOpenDoor(request, env, id) {
  if (rateLimited(request, `open-${id}`, RATE_DEFAULT)) return errorJson("Slow down a little.", 429);
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  let body = {};
  try { body = await request.json(); } catch { /* an empty body opens "today" */ }
  const n = Math.floor(Number(body?.door ?? 0));
  if (!Number.isInteger(n) || n < 1 || n > 24) return errorJson("door must be 1-24.", 400);
  const unlockIndex = computeUnlockIndex(loaded.cal.unlock_date, loaded.cal.timezone);
  const today = todayInTZ(loaded.cal.timezone) || addDays(loaded.cal.unlock_date, 0);
  if (n > unlockIndex) return json({ door: n, state: "locked", opens: 0 }, 200);
  await env.DB.prepare(
    `INSERT INTO door_opens (calendar_id, door, day, count) VALUES (?, ?, ?, 1)
     ON CONFLICT (calendar_id, door, day) DO UPDATE SET count = count + 1`
  ).bind(id, n, today).run();
  return json({ door: n, state: "open", opens: 1 });
}

async function handleUploadMedia(request, env) {
  if (rateLimited(request, "media-upload", { window: 3600, max: 100 })) return errorJson("Too many uploads. Try again later.", 429);
  const form = await request.formData().catch(() => null);
  if (!form) return errorJson("Send the media as multipart form data with file, calendar_id, edit_token, door and kind.", 400);
  const id = String(form.get("calendar_id") || "");
  const token = String(form.get("edit_token") || "");
  const n = Math.floor(Number(form.get("door") || 0));
  const kind = String(form.get("kind") || "");
  const file = form.get("file");
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  if (!token || (await sha256Hex(token)) !== loaded.cal.edit_token_hash) return errorJson("Invalid edit token.", 403);
  if (!file || typeof file === "string") return errorJson("No file was sent.", 400);
  if (!env.MEDIA) return errorJson("media_storage_not_configured", 503);
  if (!["photo", "video"].includes(kind)) return errorJson("kind must be photo or video.", 400);
  const paid = loaded.cal.classic === 1;
  const limits = { photo: paid ? PAID_PHOTO_LIMIT : FREE_PHOTO_LIMIT, video: PAID_VIDEO_LIMIT };
  if (file.size > limits[kind]) return errorJson(`That ${kind} is larger than the ${Math.round(limits[kind] / 1048576)} MB limit.`, 413);
  if (kind === "video" && loaded.cal.classic !== 1) return errorJson("Uploaded video doors come with a paid plan.", 402);
  const ext = (file.name.split(".").pop() || "bin").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) || "bin";
  const media_key = `${id}/door-${n}-${Date.now().toString(36)}.${ext}`;
  await env.MEDIA.put(media_key, file.stream(), { httpMetadata: { contentType: file.type || "application/octet-stream" } });
  await env.DB.prepare("UPDATE doors SET kind = ?, media_key = ?, updated_at = ? WHERE calendar_id = ? AND n = ?")
    .bind(kind, media_key, nowIso(), id, n).run();
  return json({ media_key, url: `/api/media/${media_key}`, bytes: file.size }, 201);
}

async function handleGetMedia(request, env, keyRaw) {
  const key = decodeURIComponent(keyRaw);
  const id = key.split("/")[0];
  const cal = await env.DB.prepare("SELECT id, password_hash, expires_at FROM calendars WHERE id = ?").bind(id).first();
  if (!cal) return errorJson("Not found.", 404);
  if (cal.password_hash && getCookie(request, `unlock_${id}`) !== (await hmacHex(cal.password_hash, id))) return errorJson("This calendar is locked. Enter its password first.", 401);
  // The example calendar's own images ship with the site (public/images/),
  // not in R2: 'view/static/<file>' serves the asset by that name.
  if (key.startsWith("view/static/")) {
    const asset = await env.ASSETS.fetch(new URL(`/images/${key.slice("view/static/".length)}`, request.url));
    if (asset.ok) {
      const headers = new Headers(asset.headers);
      headers.set("Cache-Control", "public, max-age=86400");
      return new Response(asset.body, { headers });
    }
  }
  const object = await env.MEDIA.get(key);
  if (!object) return errorJson("Not found.", 404);
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("Cache-Control", "private, max-age=3600");
  headers.set("ETag", object.httpEtag);
  return new Response(object.body, { headers });
}

// ---------- auth (Google sign-in) ----------

async function handleAuthConfig(env) {
  return json({ sign_in_ready: !!env.GOOGLE_CLIENT_ID });
}

function redirectUri(env, requestUrl) {
  return `${siteOrigin(env, requestUrl)}/api/auth/google/callback`;
}

async function handleAuthStart(request, env) {
  if (!env.GOOGLE_CLIENT_ID) {
    const acceptsHtml = (request.headers.get("Accept") || "").includes("text/html");
    if (acceptsHtml) {
      // Sign-in is not set up: answer the browser with a same-site redirect.
      // A relative Location keeps the visitor on the host that served this
      // request (a preview included) instead of jumping to a fixed origin,
      // which may not answer at all.
      return new Response(null, {
        status: 302,
        headers: { Location: "/contact/?signin=unavailable", "Cache-Control": "no-store" },
      });
    }
    return errorJson("google_auth_not_configured", 409);
  }
  const state = randomHex(16);
  const headers = { "Set-Cookie": cookieHeader("g_state", state, "Max-Age=600") };
  const params = new URLSearchParams({
    client_id: env.GOOGLE_CLIENT_ID,
    redirect_uri: redirectUri(env, request.url),
    response_type: "code",
    scope: "openid email",
    state,
    prompt: "select_account",
  });
  return new Response(null, { status: 302, headers: { ...headers, Location: `https://accounts.google.com/o/oauth2/v2/auth?${params}` } });
}

async function handleAuthCallback(request, env, requestUrl) {
  const url = new URL(requestUrl);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const back = siteOrigin(env, requestUrl) + "/";
  if (!code || !state || state !== getCookie(request, "g_state") || !env.GOOGLE_CLIENT_ID) return Response.redirect(`${back}?signin=failed`, 302);
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: redirectUri(env, requestUrl),
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return Response.redirect(`${back}?signin=failed`, 302);
  const tokens = await tokenRes.json();
  const infoRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${tokens.access_token}` } });
  if (!infoRes.ok) return Response.redirect(`${back}?signin=failed`, 302);
  const info = await infoRes.json();
  const token = randomHex(24);
  await env.DB.prepare("INSERT INTO sessions (token_hash, email, expires_at) VALUES (?, ?, ?)")
    .bind(await sha256Hex(token), info.email, new Date(Date.now() + 30 * 86400000).toISOString()).run();
  return new Response(null, { status: 302, headers: { Location: back, "Set-Cookie": cookieHeader("session", token, "Max-Age=2592000") } });
}

async function handleAuthMe(request, env) {
  const token = getCookie(request, "session");
  if (!token) return json({ signed_in: false, email: null });
  const row = await env.DB.prepare("SELECT email, expires_at FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).first();
  if (!row || row.expires_at < nowIso()) return json({ signed_in: false, email: null });
  return json({ signed_in: true, email: row.email });
}

async function handleAuthLogout(request, env) {
  const token = getCookie(request, "session");
  if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256Hex(token)).run();
  return json({ signed_in: false }, 200, { "Set-Cookie": cookieHeader("session", "", "Max-Age=0") });
}

async function handleMyCalendars(request, env) {
  const me = await handleAuthMe(request, env);
  const meBody = await me.json();
  if (!meBody.signed_in) return errorJson("Sign in to see your calendars.", 401);
  const rows = (await env.DB.prepare("SELECT id, name, unlock_date, created_at FROM calendars WHERE owner_email = ? ORDER BY created_at DESC").bind(meBody.email).all()).results || [];
  return json({ calendars: rows });
}

// ---------- payments ----------

// The pricing contract's tiers (plan pricing.md): Free maker, then the paid
// ladder. Every number here is the contract's number — the pricing page, the
// tool's cap moments and QA's metered checks all read this table.
const PRICING_PLANS = [
  {
    id: "free",
    name: "Free maker",
    price: 0,
    currency: "USD",
    period: "one-time",
    limits: { calendars_per_season: 3, photo_door_max_mb: 5, video_uploads: false, door_kinds: ["photo", "message", "youtube"], expires: "January 31 after the season" },
  },
  {
    id: "pro-calendar",
    name: "Pro Calendar",
    price: 5.99,
    currency: "USD",
    period: "one-time",
    limits: { calendars_per_season: 1, photo_door_max_mb: 50, video_door_max_mb: 200, video_uploads: true, door_kinds: ["photo", "message", "youtube", "video"], expires: "keep for years" },
  },
  {
    id: "season-pass",
    name: "Season Pass",
    price: 4.99,
    currency: "USD",
    period: "month",
    limits: { calendars_per_month: 25, photo_door_max_mb: 50, video_door_max_mb: 200, video_uploads: true, door_kinds: ["photo", "message", "youtube", "video"] },
  },
  {
    id: "season-pass-year",
    name: "Season Pass (yearly)",
    price: 29.99,
    currency: "USD",
    period: "year",
    limits: { calendars_per_month: 25, photo_door_max_mb: 50, video_door_max_mb: 200, video_uploads: true, door_kinds: ["photo", "message", "youtube", "video"] },
  },
  {
    id: "studio",
    name: "Studio",
    price: 9.99,
    currency: "USD",
    period: "month",
    limits: { calendars_per_month: 100, photo_door_max_mb: 50, video_door_max_mb: 200, video_uploads: true, door_kinds: ["photo", "message", "youtube", "video"], custom_theme: true },
  },
  {
    id: "studio-year",
    name: "Studio (yearly)",
    price: 99.99,
    currency: "USD",
    period: "year",
    limits: { calendars_per_month: 100, photo_door_max_mb: 50, video_door_max_mb: 200, video_uploads: true, door_kinds: ["photo", "message", "youtube", "video"], custom_theme: true },
  },
];

function stripeKey(env) {
  // The Worker picks its key by the environment it runs in (wrangler.toml):
  // the preview charges with the owner's TEST key, production with the live
  // one at go-live. The mode is read from the key itself (sk_live_/rk_live_
  // is live), never from a flag.
  const key =
    env.SHIPSITE_ENVIRONMENT === "production"
      ? env.PAYMENT_SECRET_KEY || ""
      : env.PAYMENT_TEST_SECRET_KEY || "";
  return key.startsWith("sk_live_") || key.startsWith("rk_live_") ? { key, mode: "live" } : key ? { key, mode: "test" } : null;
}

// A paid tier's Stripe catalog ids are wrangler.toml vars named for the tier,
// picked by the environment: [env.preview.vars] carries the TEST ids,
// [env.production.vars] the live ids once go-live makes them.
function tierVar(env, tierId, kind) {
  return env[`STRIPE_${kind}_${tierId.toUpperCase().replace(/-/g, "_")}`] || "";
}

function payProducts(env) {
  const products = {};
  for (const tier of PRICING_PLANS) {
    if (tier.id === "free") continue;
    const productId = tierVar(env, tier.id, "PRODUCT");
    if (productId) products[tier.id] = productId;
  }
  return products;
}

async function handlePayStatus(env) {
  const stripe = stripeKey(env);
  return json({
    keysBound: !!stripe,
    mode: stripe ? stripe.mode : "test",
    project: env.SHIPSITE_PROJECT_ID || null,
    products: payProducts(env),
  });
}

// GET /api/pay/plan — the caller's plan state plus every tier's enforced
// numbers, so the page, the tools and QA's metered checks read one source.
// Free use needs no account (owner decision 2026-12-02: Cloudflare storage at
// zero marginal cost): an anonymous caller sits on the free tier and nothing
// is metered against an identity, so `used` stays empty.
async function handlePayPlan(request, env) {
  const [free] = PRICING_PLANS;
  const plans = Object.fromEntries(PRICING_PLANS.map((p) => [p.id, { limits: { ...p.limits } }]));
  const freeAnswer = {
    paid: false,
    plan: "free",
    limits: { ...free.limits },
    used: {},
    plans,
    offers: [],
  };
  // A subscription buyer proves themselves with the manage token they were
  // given once on the return address: the entitlement is read from Stripe
  // (the subscription's live status), never from a browser claim.
  const url = new URL(request.url);
  const orderId = (url.searchParams.get("order") || "").slice(0, 64);
  const manage = (url.searchParams.get("manage") || "").slice(0, 64);
  if (!orderId || !manage) return json(freeAnswer);
  const stripe = stripeKey(env);
  if (!stripe) return json(freeAnswer);
  const order = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ? AND store = 'stripe'").bind(orderId).first().catch(() => null);
  if (!order || order.manage_token !== manage || order.status !== "granted") return json(freeAnswer);
  const tier = PRICING_PLANS.find((p) => p.id === order.tier);
  if (!tier || !order.subscription_id) {
    // One-time purchases carry no subscription; their entitlement lives on
    // the calendar the order granted, not on the caller.
    return json(freeAnswer);
  }
  let sub = null;
  try {
    const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(order.subscription_id)}`, {
      headers: { Authorization: `Bearer ${stripe.key}` },
    });
    if (res.ok) sub = await res.json();
  } catch {}
  const active = !!sub && ["active", "trialing", "past_due"].includes(sub.status);
  if (!active) return json(freeAnswer);
  return json({
    paid: true,
    plan: tier.id,
    renews: !sub.cancel_at_period_end,
    planName: tier.name,
    limits: { ...tier.limits },
    used: {},
    plans,
    offers: [],
  });
}

// Site analytics events (the page's own counters). Purchase and checkout
// events are revenue events: they are written by the payment webhook only.
async function handleSiteEvent(request, env) {
  if (rateLimited(request, "site-events", { window: 60, max: 120 })) return errorJson("Too many events. Try again shortly.", 429);
  let body = null;
  try { body = await request.json(); } catch { return errorJson("Invalid JSON body.", 400); }
  const name = typeof body?.name === "string" ? body.name : "";
  if (!/^[a-z][a-z0-9_]{1,39}$/.test(name)) return errorJson("Invalid event name.", 400);
  if (["purchase", "refund", "checkout_started", "checkout_completed"].includes(name)) {
    return errorJson("Revenue events are recorded by the payment webhook, not the page.", 400);
  }
  const path = typeof body?.path === "string" ? body.path.slice(0, 300) : null;
  const props = body?.props && typeof body.props === "object" ? JSON.stringify(body.props).slice(0, 2000) : null;
  const sid = typeof body?.sid === "string" && body.sid ? body.sid.slice(0, 64) : null;
  const id = await recordEvent(env, name, path, props, sid);
  return json({ ok: true, id }, 202);
}

// One helper at the moment each event happens: every row written into
// shipsite_events carries this deployment's fixed Shipsite project id, read
// from the SHIPSITE_PROJECT_ID Worker var. The value never comes from the
// request or props. Server-written revenue events (checkout_started) use the
// "evs_" id prefix; page-posted events keep "evt_".
async function recordEvent(env, name, path, props, sid, serverEvent = false) {
  await ensureSchema(env);
  const id = (serverEvent ? "evs_" : "evt_") + randomHex(8);
  await env.DB.prepare(
    "INSERT INTO shipssite_events (id, name, path, props, occurred_at, sid, shipsite_project_id) VALUES (?, ?, ?, ?, ?, ?, ?)"
  )
    .bind(id, name, path, props, new Date().toISOString(), sid, env.SHIPSITE_PROJECT_ID || null)
    .run();
  return id;
}

// The week's real results count for the home page: how many calendars were
// created in the last 7 days, excluding the seeded example calendar ("view").
async function handleSiteStats(env) {
  await ensureSchema(env);
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM calendars WHERE created_at >= ? AND id != 'view'")
    .bind(cutoff)
    .first();
  return json({ calendarsLastWeek: row ? row.n : 0 });
}

async function handlePayCheckout(request, env) {
  if (request.method === "GET") {
    // A visitor's click on a checkout link lands here when the form was not
    // submitted by script; route it through the same handler.
    const url = new URL(request.url);
    return startCheckout(env, url.searchParams.get("plan") || "", url.searchParams.get("calendar") || "", request.url);
  }
  let body = {};
  try { body = await request.json(); } catch { /* query params carry the plan */ }
  return startCheckout(env, body.plan || new URL(request.url).searchParams.get("plan") || "", body.calendar || "", request.url);
}

async function startCheckout(env, plan, calendarId, requestUrl) {
  const tier = PRICING_PLANS.find((p) => p.id === plan && p.id !== "free");
  if (!tier) return errorJson("Unknown paid plan.", 400);
  const stripe = stripeKey(env);
  if (!stripe) return errorJson("stripe_not_connected", 503);
  // The tier's catalog price: the checkout charges the exact active price
  // recorded in wrangler.toml for the environment it runs in. Without one
  // there is nothing to charge, so checkout refuses rather than inventing an
  // amount (reject: missing_price).
  const priceId = tierVar(env, tier.id, "PRICE");
  if (!priceId) return errorJson("missing_price", 400);
  // The catalog price itself is verified before the session opens: it must
  // be active, carry the tier's billing period (a one-time tier charges a
  // one_time price) and the approved amount and currency, else checkout
  // refuses (reject: wrong_period, amount_mismatch, missing_price).
  let price = null;
  try {
    const priceRes = await fetch(`https://api.stripe.com/v1/prices/${encodeURIComponent(priceId)}`, {
      headers: { Authorization: `Bearer ${stripe.key}` },
    });
    if (priceRes.ok) price = await priceRes.json();
  } catch {}
  if (!price || price.active === false) return errorJson("missing_price", 400);
  if (tier.period === "one-time" && price.type !== "one_time") return errorJson("wrong_period", 400);
  if (tier.period !== "one-time" && (!price.recurring || price.recurring.interval !== tier.period)) return errorJson("wrong_period", 400);
  if (Math.round(Number(price.unit_amount)) !== Math.round(tier.price * 100) || String(price.currency || "").toUpperCase() !== "USD") {
    return errorJson("amount_mismatch", 400);
  }
  const origin = siteOrigin(env, requestUrl);
  const orderId = `pay_${randomHex(10)}`;
  // The order is persisted before the redirect: an opaque key bound to the
  // project, store, mode, tier, period, approved amount and currency, so the
  // return and the webhook can only ever grant what was recorded here.
  await ensureSchema(env);
  await env.DB.prepare(
    `INSERT INTO pay_orders (id, project, store, mode, tier, period, amount_usd, currency, price_id, calendar, status, created_at)
     VALUES (?, ?, 'stripe', ?, ?, ?, ?, 'USD', ?, ?, 'pending', ?)`
  )
    .bind(orderId, env.SHIPSITE_PROJECT_ID || null, stripe.mode, tier.id, tier.period, tier.price, priceId, calendarId || null, nowIso())
    .run();
  const params = new URLSearchParams({
    mode: tier.period === "one-time" ? "payment" : "subscription",
    "line_items[0][price]": priceId,
    "line_items[0][quantity]": "1",
    success_url: `${origin}/api/pay/return?order=${orderId}${calendarId ? `&calendar=${encodeURIComponent(calendarId)}` : ""}&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/pricing/`,
    client_reference_id: orderId,
    "metadata[shipsite_project_id]": env.SHIPSITE_PROJECT_ID || "",
    "metadata[shipsite_tier_id]": tier.id,
    "metadata[order_id]": orderId,
  });
  let res;
  try {
    res = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: { Authorization: `Bearer ${stripe.key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: params,
    });
  } catch {
    return errorJson("checkout_upstream_failed", 502);
  }
  let data;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  if (!res.ok) {
    await env.DB.prepare("UPDATE pay_orders SET status = 'failed' WHERE id = ?").bind(orderId).run().catch(() => {});
    return errorJson(data?.error?.message || "checkout_upstream_failed", 502);
  }
  await env.DB.prepare("UPDATE pay_orders SET session_id = ?, status = 'opened' WHERE id = ?").bind(data.id || null, orderId).run().catch(() => {});
  // The funnel's "opened checkout" step: the session exists and the buyer is
  // on their way to the provider's hosted page. The page itself may not send
  // this event (handleSiteEvent refuses it); purchase and refund stay with
  // the webhook. A failed log never blocks the checkout.
  try {
    await recordEvent(
      env,
      "checkout_started",
      new URL(requestUrl).pathname,
      JSON.stringify({ plan: tier.id, session: data.id }),
      null,
      true,
    );
  } catch {}
  return json({ url: data.url, id: data.id, order: orderId }, 201);
}

// One atomic, idempotent grant, keyed by store, mode and order. Both the
// signed webhook and the return-side server verification call this. The
// order's recorded bindings (project, tier, period, amount, currency) must
// match what the provider settled before a single conditional UPDATE flips
// the status, so a duplicate callback grants nothing twice and a pending,
// refunded or mismatched session never grants at all.
async function grantOrder(env, { store, mode, orderId, projectId, tier, amountUsd, currency, subscriptionId }) {
  if (!orderId || !tier) return { granted: false, reason: "missing_binding" };
  await ensureSchema(env);
  const order = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ?").bind(orderId).first();
  if (!order) return { granted: false, reason: "unknown_order" };
  if (order.store !== store || order.mode !== mode) return { granted: false, reason: "store_or_mode_mismatch" };
  if (order.tier !== tier) return { granted: false, reason: "tier_mismatch" };
  if (projectId && order.project && order.project !== projectId) return { granted: false, reason: "project_mismatch" };
  if (Math.round(Number(order.amount_usd) * 100) !== Math.round(Number(amountUsd) * 100)) return { granted: false, reason: "amount_mismatch" };
  if (String(order.currency).toUpperCase() !== String(currency).toUpperCase()) return { granted: false, reason: "currency_mismatch" };
  const flipped = await env.DB.prepare(
    "UPDATE pay_orders SET status = 'granted', granted_at = ? WHERE id = ? AND store = ? AND mode = ? AND status IN ('pending','opened')"
  ).bind(nowIso(), orderId, store, mode).run();
  if (!flipped.meta || flipped.meta.changes !== 1) {
    const after = await env.DB.prepare("SELECT status FROM pay_orders WHERE id = ?").bind(orderId).first();
    if (after && after.status === "granted") return { granted: true, already: true }; // duplicate callback: idempotent replay
    return { granted: false, reason: "not_grantable" };
  }
  // Provider refs + the buyer's manage token: the subscription id lets the
  // webhook keep the entitlement alive on renewals and end it when the buyer
  // cancels; the token is the guest buyer's only key to /api/pay/plan and
  // /api/pay/cancel (they receive it once on the return address).
  const manageToken = `mgt_${randomHex(16)}`;
  await env.DB.prepare("UPDATE pay_orders SET subscription_id = ?, manage_token = ? WHERE id = ?")
    .bind(subscriptionId || null, manageToken, orderId)
    .run()
    .catch(() => {});
  // the entitlement itself: the calendar this order was created for unlocks
  if (order.calendar) {
    await env.DB.prepare("UPDATE calendars SET classic = 1 WHERE id = ?").bind(order.calendar).run().catch(() => {});
  }
  recordEvent(env, "purchase", "/api/pay/webhook", JSON.stringify({ plan: tier, amount_usd: amountUsd, currency, order: orderId }), null, true).catch(() => {});
  return { granted: true, already: false, manageToken };
}

// Delivery receipt on return: the original checkout is retrieved
// server-side with the key this environment charges with, never trusted
// from the URL. A settled session whose bindings match its recorded order
// grants the tier; anything pending, mismatched or unverifiable stays
// ungranted and the visitor lands back on pricing.
async function handlePayReturn(request, env) {
  const url = new URL(request.url);
  const origin = siteOrigin(env, request.url);
  const orderId = url.searchParams.get("order") || "";
  const sessionId = url.searchParams.get("session_id") || "";
  const calendarId = url.searchParams.get("calendar") || "";
  const stripe = stripeKey(env);
  let receipt = null;
  if (sessionId) {
    if (stripe) {
      try {
        const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`, {
          headers: { Authorization: `Bearer ${stripe.key}` },
        });
        if (res.ok) receipt = await res.json();
      } catch {}
    }
  }
  // A settled one-time payment and a subscription's paid first invoice both
  // grant; the session's mode comes from Stripe itself, never assumed.
  let granted = false;
  let manageToken = "";
  if (receipt && receipt.payment_status === "paid" && (receipt.mode === "payment" || receipt.mode === "subscription")) {
    const id = receipt.client_reference_id || orderId || receipt.metadata?.order_id || "";
    const grant = await grantOrder(env, {
      store: "stripe",
      mode: stripe.mode,
      orderId: id,
      projectId: receipt.metadata?.shipsite_project_id,
      tier: receipt.metadata?.shipsite_tier_id,
      amountUsd: (receipt.amount_total || 0) / 100,
      currency: receipt.currency || "usd",
      subscriptionId: receipt.subscription || null,
    });
    granted = grant.granted;
    manageToken = grant.manageToken || "";
  }
  const paidMarker = granted ? "1" : "pending";
  const manage = granted && manageToken ? `&manage=${encodeURIComponent(manageToken)}` : "";
  const target = calendarId
    ? `${origin}/c/${encodeURIComponent(calendarId)}/?paid=${paidMarker}&order=${encodeURIComponent(orderId)}${manage}`
    : `${origin}/pricing/?paid=${paidMarker}&order=${encodeURIComponent(orderId)}${manage}`;
  return new Response(null, { status: 302, headers: { Location: target } });
}

async function handlePayWebhook(request, env) {
  const secret = env.STRIPE_WEBHOOK_SECRET;
  if (!secret) return errorJson("stripe_not_connected", 503);
  const sig = request.headers.get("Stripe-Signature") || "";
  const payload = await request.text();
  const parts = Object.fromEntries(sig.split(",").map((p) => p.split("=")));
  const expected = await hmacHex(secret, `${parts.t}.${payload}`);
  if (!parts.v1 || parts.v1 !== expected) return errorJson("Invalid signature.", 400);
  let event;
  try {
    event = JSON.parse(payload);
  } catch {
    return errorJson("Invalid webhook payload.", 400);
  }
  const mode = env.SHIPSITE_ENVIRONMENT === "production" ? "live" : "test";
  const session = event.data?.object || {};
  const orderId = session.client_reference_id || session.metadata?.order_id || "";
  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    if (session.payment_status === "paid" || event.type === "checkout.session.async_payment_succeeded") {
      await grantOrder(env, {
        store: "stripe",
        mode,
        orderId,
        projectId: session.metadata?.shipsite_project_id,
        tier: session.metadata?.shipsite_tier_id,
        amountUsd: (session.amount_total || 0) / 100,
        currency: session.currency || "usd",
        subscriptionId: session.subscription || null,
      });
    }
  } else if (event.type === "checkout.session.async_payment_failed" || event.type === "checkout.session.expired") {
    if (orderId) {
      await env.DB.prepare("UPDATE pay_orders SET status = 'failed' WHERE id = ? AND store = 'stripe' AND status IN ('pending','opened')")
        .bind(orderId)
        .run()
        .catch(() => {});
    }
  } else if (event.type === "invoice.paid") {
    // A renewal month: the entitlement stays alive (nothing to re-grant) and
    // the renewal is recorded once — the order's last_invoice_id dedupes
    // Stripe's retries of the same invoice.
    const invoice = session;
    const subId = typeof invoice.subscription === "string" ? invoice.subscription : "";
    if (invoice.status === "paid" && subId) {
      const order = await env.DB.prepare("SELECT id, tier FROM pay_orders WHERE subscription_id = ? AND store = 'stripe' AND status = 'granted'")
        .bind(subId)
        .first()
        .catch(() => null);
      if (order) {
        const flipped = await env.DB.prepare(
          "UPDATE pay_orders SET last_invoice_id = ? WHERE id = ? AND (last_invoice_id IS NULL OR last_invoice_id != ?)"
        )
          .bind(invoice.id, order.id, invoice.id)
          .run()
          .catch(() => null);
        if (flipped && flipped.meta && flipped.meta.changes === 1) {
          recordEvent(env, "purchase", "/api/pay/webhook", JSON.stringify({ plan: order.tier, amount_usd: (invoice.amount_paid || 0) / 100, currency: invoice.currency || "usd", order: order.id, renewal: true }), null, true).catch(() => {});
        }
      }
    }
  } else if (event.type === "customer.subscription.deleted") {
    // The buyer ended the plan (via /api/pay/cancel or the provider's
    // dashboard): the order stops counting as granted immediately.
    if (session.id) {
      await env.DB.prepare("UPDATE pay_orders SET status = 'canceled' WHERE subscription_id = ? AND store = 'stripe' AND status = 'granted'")
        .bind(session.id)
        .run()
        .catch(() => {});
    }
  } else if (event.type === "charge.refunded") {
    const refundId = session.metadata?.order_id || "";
    if (refundId) {
      const order = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ? AND store = 'stripe'").bind(refundId).first().catch(() => null);
      if (order && order.status === "granted") {
        await env.DB.prepare("UPDATE pay_orders SET status = 'refunded' WHERE id = ?").bind(refundId).run().catch(() => {});
        recordEvent(env, "refund", "/api/pay/webhook", JSON.stringify({ plan: order.tier, amount_usd: (session.amount_refunded || session.amount || 0) / 100, order: refundId }), null, true).catch(() => {});
      }
    }
  }
  return json({ received: true });
}

async function handlePayPortal(request, env) {
  // One-time purchases have no subscription to manage; there is no portal.
  return new Response(null, { status: 302, headers: { Location: `${siteOrigin(env, request.url)}/pricing/` } });
}

// POST /api/pay/cancel — the guest buyer's cancel path for a subscription
// (Season Pass, Studio). The manage token from the return address is the
// proof; the cancellation is at period end, so the buyer keeps the month
// (or year) already paid for, and calendars already made stay as they are.
async function handlePayCancel(request, env) {
  if (request.method !== "POST") return errorJson("Use POST.", 405);
  let body = null;
  try {
    body = await request.json();
  } catch {
    return errorJson("Invalid JSON body.", 400);
  }
  const orderId = String(body?.order ?? "").slice(0, 64);
  const manage = String(body?.manage ?? "").slice(0, 64);
  if (!orderId || !manage) return errorJson("Canceling needs the order id and the manage code from your return page.", 400);
  const stripe = stripeKey(env);
  if (!stripe) return errorJson("stripe_not_connected", 503);
  const order = await env.DB.prepare("SELECT * FROM pay_orders WHERE id = ? AND store = 'stripe'").bind(orderId).first().catch(() => null);
  if (!order || order.manage_token !== manage || !order.subscription_id) return errorJson("No subscription found for this order.", 404);
  if (order.status !== "granted") return errorJson("This order is not an active subscription.", 409);
  let sub = null;
  try {
    const res = await fetch(`https://api.stripe.com/v1/subscriptions/${encodeURIComponent(order.subscription_id)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${stripe.key}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ cancel_at_period_end: "true" }),
    });
    if (res.ok) sub = await res.json();
  } catch {}
  if (!sub) return errorJson("The plan could not be canceled just now. Please try again or write to us.", 502);
  return json({ canceled: true, endsAt: sub.current_period_end || null });
}

// ---------- contact ----------

async function handleContact(request, env) {
  if (await rateLimitedDb(env, request, "contact", RATE_CONTACT)) return json({ sent: false, error: "Too many messages from this address. Please try again later." }, 429);
  const url = new URL(request.url);
  let payload = {};
  try { payload = await request.json(); } catch { /* fall through to validation */ }
  const message = String(payload.message ?? "").trim().slice(0, 5000);
  const email = String(payload.email ?? "").trim();
  if (!message) return json({ sent: false, error: "Please write a message." }, 400);
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ sent: false, error: "Please give an email address we can reply to." }, 400);
  const id = `msg_${randomHex(8)}`;
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)")
    .bind(id, url.searchParams.get("path") || String(payload.path || "/contact/"), JSON.stringify({ name: payload.name || null, email, message, ...pickExtras(payload) }), nowIso()).run();
  return json({ sent: true, id });
}

function pickExtras(payload) {
  const out = {};
  for (const [k, v] of Object.entries(payload)) {
    if (!["name", "email", "message", "path"].includes(k) && typeof v === "string" && v.length < 300) out[k] = v;
  }
  return out;
}

// ---------- router ----------

/* D1 is created by migrations/ under wrangler.toml, but a fresh environment
 * (the build check's own local run, a brand-new database) may not have them
 * applied yet — make the schema self-healing so the API never 500s on a
 * missing table. Shapes match migrations/001_init.sql + 002. */
// The example calendar 'view' — see migrations/003_example_calendar.sql. The
// schema self-heal covers tables only, so fresh databases get the seed here.
const EXAMPLE_CALENDAR_SQL = `
INSERT OR IGNORE INTO calendars (id, name, unlock_date, timezone, edit_token_hash, password_hash, classic, created_at, expires_at)
VALUES ('view', 'The Example Advent Calendar', '2026-11-01', 'UTC',
        'b9f6e2b2f2f8f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2',
        NULL, 0, '2026-12-01T00:00:00.000Z', NULL);
UPDATE doors SET kind='message', media_key=NULL,
  message='First snowy walk of the season — boots by the door, cocoa after.'
  WHERE calendar_id='view' AND n=3;
UPDATE doors SET message='Day five: a snowy walk through the old town at dusk, and the wreath is finally up. Come in from the cold.'
  WHERE calendar_id='view' AND n=5;
`;

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS calendars (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  creator TEXT,
  unlock_date TEXT NOT NULL,
  timezone TEXT NOT NULL DEFAULT 'UTC',
  edit_token_hash TEXT NOT NULL,
  password_hash TEXT,
  classic INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE TABLE IF NOT EXISTS doors (
  calendar_id TEXT NOT NULL,
  n INTEGER NOT NULL,
  kind TEXT NOT NULL DEFAULT 'empty',
  message TEXT,
  video_url TEXT,
  media_key TEXT,
  updated_at TEXT,
  PRIMARY KEY (calendar_id, n)
);
CREATE TABLE IF NOT EXISTS shipssite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT,
  shipsite_project_id TEXT
);
CREATE TABLE IF NOT EXISTS door_opens (
  calendar_id TEXT NOT NULL,
  door INTEGER NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (calendar_id, door, day)
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at INTEGER
);
CREATE TABLE IF NOT EXISTS rate_hits (
  bucket TEXT NOT NULL,
  hit_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_hits_by_bucket ON rate_hits (bucket, hit_at);
CREATE INDEX IF NOT EXISTS shipssite_events_by_project ON shipssite_events (shipsite_project_id, occurred_at);
CREATE TABLE IF NOT EXISTS pay_orders (
  id TEXT PRIMARY KEY,
  project TEXT,
  store TEXT NOT NULL,
  mode TEXT NOT NULL,
  tier TEXT NOT NULL,
  period TEXT NOT NULL,
  amount_usd REAL NOT NULL,
  currency TEXT NOT NULL,
  price_id TEXT,
  session_id TEXT,
  calendar TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  granted_at TEXT,
  subscription_id TEXT,
  manage_token TEXT,
  last_invoice_id TEXT
);
CREATE INDEX IF NOT EXISTS pay_orders_by_session ON pay_orders (session_id);
CREATE INDEX IF NOT EXISTS pay_orders_by_project ON pay_orders (project, created_at);
`;

const schemaCache = new WeakMap();
export function ensureSchema(env) {
  if (!env.DB) return Promise.resolve();
  let ready = schemaCache.get(env.DB);
  if (!ready) {
    // D1's exec() rejects this multi-statement string, so run each CREATE
    // TABLE as its own prepared statement in one batch instead.
    ready = env.DB
      .batch(
        [...SCHEMA_SQL.split(";"), ...EXAMPLE_CALENDAR_SQL.split(";")]
          .map((s) => s.trim())
          .filter(Boolean)
          .map((s) => env.DB.prepare(s))
      )
      .then(() =>
        // Older databases lack the creator column and the events' project id
        // (migrations/004); a duplicate-column error here simply means the
        // schema is already current.
        Promise.all([
          env.DB.prepare("ALTER TABLE calendars ADD COLUMN creator TEXT").run().catch(() => {}),
          env.DB.prepare("ALTER TABLE shipssite_events ADD COLUMN shipsite_project_id TEXT").run().catch(() => {}),
          env.DB.prepare("ALTER TABLE pay_orders ADD COLUMN subscription_id TEXT").run().catch(() => {}),
          env.DB.prepare("ALTER TABLE pay_orders ADD COLUMN manage_token TEXT").run().catch(() => {}),
          env.DB.prepare("ALTER TABLE pay_orders ADD COLUMN last_invoice_id TEXT").run().catch(() => {}),
        ])
      )
      .catch((err) => {
      schemaCache.delete(env.DB);
      throw err;
    });
    schemaCache.set(env.DB, ready);
  }
  return ready;
}

export async function handleApi(request, env) {
  try { await ensureSchema(env); } catch (e) { console.error(`schema:${e.message}`); }
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, "");
  const seg = path.split("/").filter(Boolean); // ["api", ...]
  const method = request.method;
  try {
    if (seg[1] === "calendars") {
      if (seg.length === 2 && method === "POST") return await handleCreateCalendar(request, env);
      if (seg.length === 4 && method === "POST" && seg[3] === "password") return await handleSetPasswordFromBody(request, env, seg[2], await readJsonBody(request));
      if (seg.length === 4 && method === "POST" && seg[3] === "open") return await handleOpenDoorFromBody(request, env, seg[2], await readJsonBody(request));
      if (seg.length === 4 && method === "POST" && seg[3] === "unlock") return await handleUnlockCalendar(request, env, seg[2]);
      if (seg.length === 3) {
        if (method === "GET") return await handleGetCalendar(request, env, seg[2]);
        if (method === "PUT") return await handleUpdateCalendar(request, env, seg[2]);
        if (method === "POST" && url.searchParams.get("action") === "password") return await handleSetPassword(request, env, seg[2]);
        if (method === "POST" && url.searchParams.get("action") === "open") return await handleOpenDoor(request, env, seg[2]);
        // POST /api/calendars/:id without ?action= is the password route per
        // the contract's body shape ({password, edit_token} vs {door}).
        if (method === "POST") {
          const bodyText = await request.text();
          let body = {};
          try { body = JSON.parse(bodyText || "{}"); } catch { /* empty */ }
          if (body.door !== undefined) return await handleOpenDoorFromBody(request, env, seg[2], body);
          return await handleSetPasswordFromBody(request, env, seg[2], body);
        }
      }
    }
    if (seg[1] === "_site" && seg[2] === "events" && method === "POST") return await handleSiteEvent(request, env);
    if (seg[1] === "media") {
      if (method === "POST" && seg.length === 2) return await handleUploadMedia(request, env);
      if (method === "GET" && seg.length >= 3) return await handleGetMedia(request, env, seg.slice(2).join("/"));
    }
    if (seg[1] === "auth") {
      if (seg[2] === "config" && method === "GET") return await handleAuthConfig(env);
      if (seg[2] === "google" && seg[3] === "start" && method === "GET") return await handleAuthStart(request, env);
      if (seg[2] === "google" && seg[3] === "callback" && method === "GET") return await handleAuthCallback(request, env, request.url);
      if (seg[2] === "me" && method === "GET") return await handleAuthMe(request, env);
      if (seg[2] === "logout" && method === "POST") return await handleAuthLogout(request, env);
    }
    if (seg[1] === "me" && seg[2] === "calendars" && method === "GET") return await handleMyCalendars(request, env);
    if (seg[1] === "pay") {
      if (seg[2] === "plan" && method === "GET") return await handlePayPlan(request, env);
      if (seg[2] === "status" && method === "GET") return await handlePayStatus(env);
      if (seg[2] === "checkout") return await handlePayCheckout(request, env);
      if (seg[2] === "return" && method === "GET") return await handlePayReturn(request, env);
      if (seg[2] === "webhook" && method === "POST") return await handlePayWebhook(request, env);
      if (seg[2] === "portal" && method === "GET") return await handlePayPortal(request, env);
      if (seg[2] === "cancel" && method === "POST") return await handlePayCancel(request, env);
    }
    if (path === "/api/_site/contact" && method === "POST") return await handleContact(request, env);
    if (path === "/api/_site/stats" && method === "GET") return await handleSiteStats(env);
    return errorJson("Not found.", 404);
  } catch (e) {
    console.error(`api-error:${path}:${e.message}`);
    return errorJson("Something went wrong on our side. Please try again.", 500);
  }
}

async function readJsonBody(request) {
  try { return await request.json(); } catch { return {}; }
}

async function handleOpenDoorFromBody(request, env, id, body) {
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  const n = Math.floor(Number(body.door ?? 0));
  if (!Number.isInteger(n) || n < 1 || n > 24) return errorJson("door must be 1-24.", 400);
  const unlockIndex = computeUnlockIndex(loaded.cal.unlock_date, loaded.cal.timezone);
  if (n > unlockIndex) return json({ door: n, state: "locked", opens: 0 }, 200);
  const today = todayInTZ(loaded.cal.timezone) || addDays(loaded.cal.unlock_date, 0);
  await env.DB.prepare(
    `INSERT INTO door_opens (calendar_id, door, day, count) VALUES (?, ?, ?, 1)
     ON CONFLICT (calendar_id, door, day) DO UPDATE SET count = count + 1`
  ).bind(id, n, today).run();
  const row = await env.DB.prepare("SELECT count FROM door_opens WHERE calendar_id = ? AND door = ? AND day = ?").bind(id, n, today).first();
  return json({ door: n, state: "open", opens: row ? row.count : 1 });
}

async function handleUnlockCalendar(request, env, id) {
  // The recipient's password route: the calendar's own password (never the
  // edit token) verifies here and sets the unlock cookie the GET honours. A
  // wrong password answers 403 JSON — never a throw.
  if (rateLimited(request, `unlock-${id}`, { window: 600, max: 20 })) return errorJson("Too many attempts. Try again later.", 429);
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  let body;
  try { body = await request.json(); } catch { return errorJson("Invalid JSON body.", 400); }
  if (!loaded.cal.password_hash) return json({ id, password_protected: false }, 200);
  const password = String(body?.password ?? "");
  if (!password || (await sha256Hex(password)) !== loaded.cal.password_hash) {
    return errorJson("That password did not unlock this calendar.", 403);
  }
  return json({ id, password_protected: true }, 200, {
    "Set-Cookie": cookieHeader(`unlock_${id}`, await hmacHex(loaded.cal.password_hash, id), "Max-Age=2592000"),
  });
}

async function handleSetPasswordFromBody(request, env, id, body) {
  const loaded = await loadCalendar(env, id);
  if (!loaded) return errorJson("Calendar not found.", 404);
  const token = String(body?.edit_token ?? "");
  if (!token || (await sha256Hex(token)) !== loaded.cal.edit_token_hash) return errorJson("Invalid edit token.", 403);
  const password = String(body?.password ?? "");
  if (!password || password.length < 4) return errorJson("Password must be at least 4 characters.", 400);
  const hash = await sha256Hex(password);
  await env.DB.prepare("UPDATE calendars SET password_hash = ? WHERE id = ?").bind(hash, id).run();
  return json({ id, password_protected: true }, 200, { "Set-Cookie": cookieHeader(`unlock_${id}`, await hmacHex(hash, id), "Max-Age=2592000") });
}
