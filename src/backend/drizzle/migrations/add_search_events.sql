-- Migration: add search_events table and full-text search index on jobs

CREATE TABLE IF NOT EXISTS search_events (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  query TEXT NOT NULL DEFAULT '',
  filters TEXT NOT NULL DEFAULT '{}',
  "resultCount" INTEGER NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_search_events_user ON search_events("userId");
CREATE INDEX IF NOT EXISTS idx_search_events_created ON search_events("createdAt");

-- GIN index for PostgreSQL full-text search on jobs
CREATE INDEX IF NOT EXISTS idx_jobs_fts ON jobs
  USING GIN(to_tsvector('english', coalesce(title,'') || ' ' || coalesce(description,'') || ' ' || coalesce(company_name,'')));
