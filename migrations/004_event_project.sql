-- Events carry the Shipsite project id of the deployment that wrote them.
-- The value comes from the SHIPSITE_PROJECT_ID Worker var at the moment the
-- event happens, never from the request or props. Nullable: existing rows
-- keep NULL unless independent server evidence proves their origin.
-- shipssite_events is created by the runtime self-heal schema (api.mjs
-- SCHEMA_SQL), so a database that has not served the Worker yet does not
-- have the table: create it here in its final shape. Databases that still
-- hold the pre-004 shape (table without the column) are upgraded by the
-- self-heal's ALTER TABLE ... ADD COLUMN in api.mjs, which ignores a
-- duplicate-column error.
CREATE TABLE IF NOT EXISTS shipssite_events (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  path TEXT,
  props TEXT,
  occurred_at TEXT NOT NULL,
  sid TEXT,
  shipsite_project_id TEXT
);
CREATE INDEX IF NOT EXISTS shipssite_events_by_project ON shipssite_events (shipsite_project_id, occurred_at);
