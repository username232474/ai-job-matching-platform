import { expect, afterEach } from 'vitest';
import { cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { config } from 'dotenv';
import path from 'path';

// Cleanup after each test
afterEach(() => {
  cleanup();
});

// Load real .env.local for integration tests so DATABASE_URL points to Neon.
// Unit tests that need mocked values override them individually.
const envPath = path.resolve(process.cwd(), '.env.local');
config({ path: envPath });

// Fallback values for environments without .env.local (e.g. CI)
if (!process.env.DATABASE_URL) {
  process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test';
}
if (!process.env.JWT_SECRET) {
  process.env.JWT_SECRET = 'test-secret-key-min-32-chars-long!!';
}
if (!process.env.REDIS_URL) {
  process.env.REDIS_URL = 'redis://localhost:6379';
}
