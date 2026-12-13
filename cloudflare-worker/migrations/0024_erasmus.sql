-- Erasmus+ calls from Kosovo universities. The daily sync (scripts/sync-erasmus.mjs)
-- adds what it finds on universities' own sites as drafts; a moderator publishes
-- or dismisses each one, and adds calls from sites it cannot read (UP, UBT).
-- fingerprint identifies a call across syncs, so a dismissed draft stays dismissed.
CREATE TABLE IF NOT EXISTS erasmus_calls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fingerprint TEXT NOT NULL UNIQUE,
  source TEXT NOT NULL,                    -- a source id from shared/erasmus.mjs, or 'manual'
  university TEXT NOT NULL,                -- slug from shared/universities.mjs
  title TEXT NOT NULL,
  url TEXT NOT NULL,
  host TEXT,                               -- the partner university abroad
  country TEXT,                            -- its country, in Albanian
  published_on TEXT,                       -- YYYY-MM-DD, as the university dated it
  deadline TEXT,                           -- YYYY-MM-DD, when known
  note TEXT,                               -- a short line, e.g. the number of places
  status TEXT NOT NULL DEFAULT 'draft',    -- draft | published | dismissed
  moderator_id INTEGER,
  reviewed_at TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_erasmus_calls_status ON erasmus_calls(status, created_at DESC);

-- The EU's Erasmus Mundus Joint Masters catalogue, refreshed weekly by the same sync.
CREATE TABLE IF NOT EXISTS erasmus_programmes (
  project_id TEXT PRIMARY KEY,             -- EU project number
  name TEXT NOT NULL,
  acronym TEXT,
  site_url TEXT NOT NULL,
  seen_at TEXT NOT NULL                    -- last sync that found it in the catalogue
);

-- How each source fared on its last run, so a site that changes or starts
-- refusing the sync shows up in the moderation panel instead of going quiet.
CREATE TABLE IF NOT EXISTS erasmus_sync (
  source TEXT PRIMARY KEY,                 -- a source id, or 'mundus'
  last_run_at TEXT,
  last_ok_at TEXT,
  found INTEGER NOT NULL DEFAULT 0,        -- items read on the last successful run
  last_error TEXT
);
