-- Migration: Add match_score column to applications table
-- Run this against your PostgreSQL database

-- Add match_score column to applications table
ALTER TABLE applications ADD COLUMN IF NOT EXISTS match_score DECIMAL(5,2);

-- Add comment to describe the column
COMMENT ON COLUMN applications.match_score IS 'AI-computed match score between candidate profile and job requirements (0.00 to 100.00)';

-- Add index on match_score for analytics queries
CREATE INDEX IF NOT EXISTS idx_applications_match_score ON applications(match_score) WHERE match_score IS NOT NULL;
