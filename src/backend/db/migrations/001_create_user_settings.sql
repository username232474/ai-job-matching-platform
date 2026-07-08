-- Migration: Create user_settings table
-- Run this against your PostgreSQL database

-- User settings table for persisting user preferences
CREATE TABLE IF NOT EXISTS user_settings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  setting_key TEXT NOT NULL,
  setting_value JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
  CONSTRAINT unique_user_setting UNIQUE (user_id, setting_key)
);

-- Add index on user_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id);

-- Add comment to describe the table
COMMENT ON TABLE user_settings IS 'Stores user preferences including notifications, privacy settings, and other configurable options';
COMMENT ON COLUMN user_settings.setting_key IS 'The type of setting (e.g., notifications, privacy, display)';
COMMENT ON COLUMN user_settings.setting_value IS 'JSON object containing the setting configuration';
