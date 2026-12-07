-- Online Advent Calendar — initial schema (backend-contract.md, migration 001_init)
-- Calendars: anonymous creation, ownership by secret edit token (hashed).
-- Free calendars expire at the end of January after their season; Classic never expires.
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

-- Door content. kind: text | photo | video | audio | empty.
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

-- Aggregate open counts, no identifiers.
CREATE TABLE IF NOT EXISTS door_opens (
  calendar_id TEXT NOT NULL,
  door INTEGER NOT NULL,
  day TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (calendar_id, door, day)
);

-- Google sign-in sessions, 30-day rolling expiry.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

-- The platform's fixed contact-message table (owner-accounts.md shape):
-- id "msg_" + 16 lowercase hex, payload JSON with name/email/message.
CREATE TABLE IF NOT EXISTS shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at TEXT
);
