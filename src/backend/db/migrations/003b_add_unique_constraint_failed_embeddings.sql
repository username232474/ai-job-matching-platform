-- Migration: Add unique constraint to failed_embeddings
-- Run this after 003_create_failed_embeddings.sql

-- Add unique constraint on (entity_type, entity_id) to enable ON CONFLICT upserts
ALTER TABLE failed_embeddings
  ADD CONSTRAINT unique_entity_type_id UNIQUE (entity_type, entity_id);

COMMENT ON CONSTRAINT unique_entity_type_id ON failed_embeddings IS 'Ensures only one failure record per entity, enabling retry count increments on conflict';
