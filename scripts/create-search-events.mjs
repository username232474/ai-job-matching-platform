import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const sql = neon(process.env.DATABASE_URL);
await sql`
  CREATE TABLE IF NOT EXISTS search_events (
    id text PRIMARY KEY,
    user_id integer REFERENCES users(id),
    query text NOT NULL,
    filters jsonb,
    result_count integer DEFAULT 0,
    page integer DEFAULT 1,
    created_at timestamp DEFAULT NOW()
  )
`;
await sql`CREATE INDEX IF NOT EXISTS idx_search_events_user_id ON search_events(user_id)`;
await sql`CREATE INDEX IF NOT EXISTS idx_search_events_created_at ON search_events(created_at DESC)`;
console.log('✓ search_events table ready');
