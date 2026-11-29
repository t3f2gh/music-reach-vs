CREATE TABLE IF NOT EXISTS voters (
  voter_id TEXT PRIMARY KEY,
  artist TEXT NOT NULL CHECK (artist IN ('drake', 'kanye')),
  platform TEXT NOT NULL CHECK (platform IN ('spotify', 'apple', 'youtube', 'amazon')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS voters_platform_artist_idx
  ON voters (platform, artist);
