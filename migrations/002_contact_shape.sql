-- Replace the platform-era contact table (old shape: email/message/created_at)
-- with the shape this site's Worker writes (id/path/payload/created_at),
-- and drop tables left over from the site's earlier stem-separation build.

DROP TABLE IF EXISTS shipsite_stem_jobs;
DROP INDEX IF EXISTS idx_jobs_account;

DROP TABLE IF EXISTS shipsite_contact_messages;
CREATE TABLE shipsite_contact_messages (
  id TEXT PRIMARY KEY,
  path TEXT,
  payload TEXT,
  created_at INTEGER NOT NULL
);
