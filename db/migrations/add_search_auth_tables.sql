-- Migration: Add search_events, refresh_tokens, password_reset_tokens tables
-- Run this against your Neon database

-- Search events for analytics
CREATE TABLE IF NOT EXISTS search_events (
  id TEXT PRIMARY KEY,
  "userId" TEXT,
  query TEXT NOT NULL,
  filters TEXT,
  "resultCount" INTEGER NOT NULL DEFAULT 0,
  page INTEGER NOT NULL DEFAULT 1,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Refresh tokens for JWT rotation
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Password reset tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "usedAt" TIMESTAMP,
  "createdAt" TIMESTAMP DEFAULT NOW() NOT NULL
);

-- Enable pgvector extension (required for native vector similarity)
-- CREATE EXTENSION IF NOT EXISTS vector;
