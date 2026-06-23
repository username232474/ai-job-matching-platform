-- Optional: run once for safer upserts and duplicate prevention
CREATE UNIQUE INDEX IF NOT EXISTS skills_name_unique ON skills (name);
CREATE UNIQUE INDEX IF NOT EXISTS job_seeker_skills_profile_skill_unique
  ON job_seeker_skills ("jobSeekerId", "skillId");
