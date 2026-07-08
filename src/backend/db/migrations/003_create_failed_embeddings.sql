-- Migration: Create failed_embeddings table
-- Run this against your PostgreSQL database

-- Failed embeddings table for tracking embedding generation failures
CREATE TABLE IF NOT EXISTS failed_embeddings (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  error_message TEXT NOT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_retry_at TIMESTAMP
);

-- Add index on (entity_type, entity_id) for lookups and retry queries
CREATE INDEX IF NOT EXISTS idx_failed_embeddings_entity ON failed_embeddings(entity_type, entity_id);

-- Add comments to describe the table and columns
COMMENT ON TABLE failed_embeddings IS 'Tracks failed embedding generation jobs for profiles and jobs, enabling retry and admin visibility';
COMMENT ON COLUMN failed_embeddings.entity_type IS 'The type of entity that failed embedding (e.g., profile or job)';
COMMENT ON COLUMN failed_embeddings.entity_id IS 'The ID of the entity (profile ID or job ID) that failed embedding';
COMMENT ON COLUMN failed_embeddings.error_message IS 'The error message from the failed embedding attempt';
COMMENT ON COLUMN failed_embeddings.retry_count IS 'Number of times embedding generation has been retried';
COMMENT ON COLUMN failed_embeddings.last_retry_at IS 'Timestamp of the most recent retry attempt (NULL if never retried)';
