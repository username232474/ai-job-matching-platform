-- Migration: Create email_failures table for monitoring email delivery failures
CREATE TABLE IF NOT EXISTS email_failures (
  id SERIAL PRIMARY KEY,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  error_message TEXT NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_email_failures_timestamp ON email_failures(timestamp DESC);

COMMENT ON TABLE email_failures IS 'Tracks failed email send attempts for admin visibility and alerting';
