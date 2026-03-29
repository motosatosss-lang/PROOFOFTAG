-- Prompt Marketplace MVP schema

CREATE TABLE IF NOT EXISTS _migrations (
  name TEXT PRIMARY KEY,
  applied_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  prompt_text TEXT NOT NULL,
  model TEXT NOT NULL,
  price_sats INTEGER NOT NULL CHECK (price_sats > 0),
  royalty_bps INTEGER NOT NULL DEFAULT 500 CHECK (royalty_bps >= 0 AND royalty_bps <= 10000),
  seller_address TEXT NOT NULL,
  inscription_txid TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'consumed', 'delisted')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_listings_model ON listings(model);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);

CREATE TABLE IF NOT EXISTS tags (
  listing_id TEXT NOT NULL,
  tag TEXT NOT NULL,
  PRIMARY KEY (listing_id, tag),
  FOREIGN KEY (listing_id) REFERENCES listings(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tags_tag ON tags(tag);

CREATE TABLE IF NOT EXISTS purchases (
  id TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  buyer_address TEXT,
  payment_txid TEXT NOT NULL UNIQUE,
  amount_sats INTEGER NOT NULL,
  seller_share INTEGER NOT NULL,
  platform_share INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (listing_id) REFERENCES listings(id)
);

CREATE TABLE IF NOT EXISTS nonces (
  nonce TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL,
  consumed INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (listing_id) REFERENCES listings(id)
);

CREATE INDEX IF NOT EXISTS idx_nonces_expires ON nonces(expires_at);
