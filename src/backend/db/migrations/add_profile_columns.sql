-- Migration: Add missing profile columns
-- Run this in your PostgreSQL database

DO $$ 
BEGIN
    -- Add phone column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'phone'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN phone VARCHAR(50);
    END IF;

    -- Add website column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'website'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN website TEXT;
    END IF;

    -- Add github_url column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'github_url'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN github_url TEXT;
    END IF;

    -- Add linkedin_url column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'linkedin_url'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN linkedin_url TEXT;
    END IF;

    -- Add salary_min column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'salary_min'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN salary_min NUMERIC;
    END IF;

    -- Add salary_max column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'salary_max'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN salary_max NUMERIC;
    END IF;

    -- Add job_type column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'job_type'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN job_type VARCHAR(50);
    END IF;

    -- Add work_mode column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'work_mode'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN work_mode VARCHAR(50);
    END IF;

    -- Add experience_level column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'experience_level'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN experience_level VARCHAR(50);
    END IF;

    -- Add is_anonymous column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'is_anonymous'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN is_anonymous BOOLEAN DEFAULT FALSE;
    END IF;

    -- Add resume_url column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'resume_url'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN resume_url TEXT;
    END IF;

    -- Add profile_complete column
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'job_seeker_profiles' AND column_name = 'profile_complete'
    ) THEN
        ALTER TABLE job_seeker_profiles ADD COLUMN profile_complete INTEGER DEFAULT 0;
    END IF;
END $$;