-- Add talent_pool table if not exists
CREATE TABLE IF NOT EXISTS talent_pool (
  id SERIAL PRIMARY KEY,
  employer_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  candidate_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  notes TEXT,
  status VARCHAR(50) DEFAULT 'saved',
  match_score DECIMAL(5,2),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(employer_id, candidate_id)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_talent_pool_employer ON talent_pool(employer_id);
CREATE INDEX IF NOT EXISTS idx_talent_pool_candidate ON talent_pool(candidate_id);
