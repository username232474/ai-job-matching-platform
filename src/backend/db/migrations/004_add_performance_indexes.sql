-- Performance indexes for common dashboard and lookup queries
-- Requirement 11: Database Query Performance

CREATE INDEX IF NOT EXISTS idx_jobs_employer_id ON jobs("employerId");
CREATE INDEX IF NOT EXISTS idx_applications_job_seeker_id ON applications("jobSeekerId");
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications("jobId");
CREATE INDEX IF NOT EXISTS idx_job_seeker_profiles_user_id ON job_seeker_profiles("userId");
CREATE INDEX IF NOT EXISTS idx_employer_profiles_user_id ON employer_profiles("userId");
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications("userId");
CREATE INDEX IF NOT EXISTS idx_saved_jobs_job_seeker_id ON saved_jobs("jobSeekerId");
CREATE INDEX IF NOT EXISTS idx_applications_seeker_status ON applications("jobSeekerId", status);
