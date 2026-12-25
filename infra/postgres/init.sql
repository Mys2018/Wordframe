-- Wordframe PostgreSQL Schema
-- Idempotent initialization script for all tables and indexes.

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  salt TEXT NOT NULL,
  hash TEXT NOT NULL,
  progress JSONB,
  progress_version INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires BIGINT NOT NULL
);

CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires);

CREATE TABLE IF NOT EXISTS ai_quota (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  started BIGINT NOT NULL,
  used INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_credentials (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  source TEXT NOT NULL,
  iv TEXT,
  tag TEXT,
  ciphertext TEXT
);

CREATE TABLE IF NOT EXISTS ai_preferences (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  model TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS card_reports (
  id SERIAL PRIMARY KEY,
  kind TEXT NOT NULL,
  reason TEXT NOT NULL,
  sentence TEXT NOT NULL,
  answer TEXT NOT NULL DEFAULT '',
  translation TEXT NOT NULL DEFAULT '',
  comment TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS card_reports_status_idx ON card_reports (status, created_at DESC);
