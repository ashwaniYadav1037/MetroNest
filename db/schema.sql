CREATE TABLE IF NOT EXISTS listings (
 id text PRIMARY KEY,
 source_url text NOT NULL UNIQUE,
 observed_at date NOT NULL,
 active boolean NOT NULL DEFAULT true,
 payload jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS listings_active_observed ON listings (active, observed_at DESC);
