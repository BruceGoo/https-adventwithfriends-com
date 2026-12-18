-- Pay orders: an opaque order key persisted before the checkout redirect,
-- bound to the project, store, mode, tier, period, amount and currency. The
-- return path and the signed webhook grant through this record only, keyed
-- by store, mode and order.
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
  granted_at TEXT
);
CREATE INDEX IF NOT EXISTS pay_orders_by_session ON pay_orders (session_id);
CREATE INDEX IF NOT EXISTS pay_orders_by_project ON pay_orders (project, created_at);
