-- Events carry the Shipsite project id of the deployment that wrote them.
-- The value comes from the SHIPSITE_PROJECT_ID Worker var at the moment the
-- event happens, never from the request or props. Nullable: existing rows
-- keep NULL unless independent server evidence proves their origin.
ALTER TABLE shipssite_events ADD COLUMN shipsite_project_id TEXT;
CREATE INDEX IF NOT EXISTS shipssite_events_by_project ON shipssite_events (shipsite_project_id, occurred_at);
