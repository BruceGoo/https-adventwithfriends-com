-- Subscription tiers (Season Pass, Studio) bill on a Stripe subscription.
-- The order stores the provider subscription id (renewals keep the
-- entitlement alive, cancellation ends it), a one-time manage token the
-- buyer's browser receives on the return address (the guest buyer's only key
-- to /api/pay/plan and /api/pay/cancel), and the last renewal invoice id so
-- webhook retries of the same invoice grant revenue exactly once.
ALTER TABLE pay_orders ADD COLUMN subscription_id TEXT;
ALTER TABLE pay_orders ADD COLUMN manage_token TEXT;
ALTER TABLE pay_orders ADD COLUMN last_invoice_id TEXT;
