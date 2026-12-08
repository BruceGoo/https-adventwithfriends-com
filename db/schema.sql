-- Online Advent Calendar — full schema snapshot for provisioning a fresh D1.
-- This file is the union of migrations/001_init.sql, 002_contact_shape.sql and
-- 003_example_calendar.sql in their final state; keep it in sync whenever a
-- migration is added. QA's build check provisions its throwaway D1 from this
-- file, so every statement must be split-safe (no ";" inside string literals).
CREATE TABLE IF NOT EXISTS calendars (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  timezone TEXT NOT NULL,
  unlock_date TEXT NOT NULL,
  edit_token_hash TEXT NOT NULL,
  password_hash TEXT,
  classic INTEGER NOT NULL DEFAULT 0,
  owner_email TEXT,
  created_at TEXT NOT NULL,
  expires_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_owner_email ON calendars(owner_email);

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

-- Contact messages, this site's Worker shape (id/path/payload/created_at).
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at INTEGER NOT NULL
);

-- The site's own example calendar, id 'view', which the exported /c/{id} shell
-- (dist/c/view/) renders for tool samples and for anyone who opens /c/view/.
-- unlock_date in the past so every door is already open; edit token is the
-- sha256 of a fixed literal (this calendar is never edited through the API).
INSERT OR IGNORE INTO calendars (id, name, unlock_date, timezone, edit_token_hash, password_hash, classic, created_at, expires_at)
VALUES ('view', 'The Example Advent Calendar', '2026-11-01', 'UTC',
        'b9f6e2b2f2f8f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2f6f2',
        NULL, 0, '2026-12-01T00:00:00.000Z', NULL);

INSERT OR IGNORE INTO doors (calendar_id, n, kind, message, video_url, media_key, updated_at) VALUES
('view', 1, 'message', 'December has started. Behind this door there is only a small promise: the best ones come later.', NULL, NULL, NULL),
('view', 2, 'message', 'A line to keep: whatever this month brings, someone made this calendar just for you.', NULL, NULL, NULL),
('view', 3, 'message', 'First snowy walk of the season — boots by the door, cocoa after.', NULL, NULL, NULL),
('view', 4, 'message', 'Day four. Put the kettle on, today''s door is best read slowly.', NULL, NULL, NULL),
('view', 5, 'message', 'Day five: a snowy walk through the old town at dusk, and the wreath is finally up. Come in from the cold.', NULL, NULL, NULL),
('view', 6, 'message', '(A hole. Sorry — the calendar said what it said.)', NULL, NULL, NULL),
('view', 7, 'message', 'Half of week one done. Open the next window in your house too, it is that kind of evening.', NULL, NULL, NULL),
('view', 8, 'message', 'A memory from the maker of this calendar, written here so it is saved somewhere.', NULL, NULL, NULL),
('view', 9, 'photo', 'Street lights on the way home — the walk this calendar was written on.', NULL, 'view/static/street-lights-evening.png', NULL),
('view', 10, 'message', 'Ten down, fourteen to go. Take this as permission to open one chocolate early.', NULL, NULL, NULL),
('view', 11, 'message', 'Today''s door holds nothing but a thank-you for opening it.', NULL, NULL, NULL),
('view', 12, 'video', 'A public-domain film from NASA — the earth turning, for a minute of December.', 'https://www.youtube.com/watch?v=21X5lGlHOfg', NULL, NULL),
('view', 13, 'message', 'Lucky door thirteen: the best sentence of the whole calendar goes here.', NULL, NULL, NULL),
('view', 14, 'message', 'A small recipe: butter, sugar, flour, and an afternoon. That is the whole recipe.', NULL, NULL, NULL),
('view', 15, 'message', 'Halfway. If you have opened every door so far, this one is a small bow.', NULL, NULL, NULL),
('view', 16, 'message', 'Today''s door asks you to call someone instead of opening anything.', NULL, NULL, NULL),
('view', 17, 'message', 'A list with one item: things to look forward to. (Look forward to tomorrow.)', NULL, NULL, NULL),
('view', 18, 'photo', 'An evening phone screen, mid-December, mid-conversation.', NULL, 'view/static/phone-evening-light.png', NULL),
('view', 19, 'message', 'Six doors left. The calendar is now longer than your patience, probably.', NULL, NULL, NULL),
('view', 20, 'message', 'A joke saved for exactly this day, and now spent.', NULL, NULL, NULL),
('view', 21, 'message', 'Three to go. Start the kettle again, the last stretch needs it.', NULL, NULL, NULL),
('view', 22, 'message', 'Door twenty-two carries a single word: soon.', NULL, NULL, NULL),
('view', 23, 'message', 'One more door after this. No pressure, but everyone is talking about it.', NULL, NULL, NULL),
('view', 24, 'video', 'The last door: a public-domain film from NASA — the moon, close up, from Apollo.', 'https://www.youtube.com/watch?v=sTBIYExpR2k', NULL, NULL);
