/**
 * Migration: create all tables missing from the production DB.
 * Safe to re-run — all statements use IF NOT EXISTS.
 * Run: node src/scripts/migrate-missing-tables.mjs
 */
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  console.log('Running missing-tables migration...\n');

  // 1. employer_profiles
  await sql`
    CREATE TABLE IF NOT EXISTS employer_profiles (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      company_name varchar(255),
      company_description text,
      website varchar(255),
      industry varchar(100),
      company_size varchar(50),
      logo_url text,
      location varchar(255),
      created_at timestamp DEFAULT NOW(),
      updated_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ employer_profiles');

  // 2. refresh_tokens
  await sql`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      token text UNIQUE NOT NULL,
      expires_at timestamp NOT NULL,
      created_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ refresh_tokens');

  // 3. email_verification_tokens
  await sql`
    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      token text UNIQUE NOT NULL,
      expires_at timestamp NOT NULL,
      used_at timestamp,
      created_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ email_verification_tokens');

  // 4. password_reset_tokens
  await sql`
    CREATE TABLE IF NOT EXISTS password_reset_tokens (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      token text UNIQUE NOT NULL,
      expires_at timestamp NOT NULL,
      used_at timestamp,
      created_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ password_reset_tokens');

  // 5. saved_jobs
  await sql`
    CREATE TABLE IF NOT EXISTS saved_jobs (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      job_id integer REFERENCES jobs(id),
      created_at timestamp DEFAULT NOW(),
      UNIQUE(user_id, job_id)
    )
  `;
  console.log('✓ saved_jobs');

  // 6. saved_searches
  await sql`
    CREATE TABLE IF NOT EXISTS saved_searches (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      name varchar(255),
      query text,
      filters jsonb,
      created_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ saved_searches');

  // 7. recommendation_events
  await sql`
    CREATE TABLE IF NOT EXISTS recommendation_events (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      job_id integer REFERENCES jobs(id),
      event_type varchar(50),
      created_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ recommendation_events');

  // 8. talent_pool
  await sql`
    CREATE TABLE IF NOT EXISTS talent_pool (
      id serial PRIMARY KEY,
      employer_id integer REFERENCES users(id),
      candidate_id integer REFERENCES users(id),
      notes text,
      status varchar(50) DEFAULT 'saved',
      match_score decimal(5,2),
      created_at timestamp DEFAULT NOW(),
      updated_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ talent_pool');

  // 9. audit_logs
  await sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id serial PRIMARY KEY,
      user_id integer REFERENCES users(id),
      action varchar(100) NOT NULL,
      entity_type varchar(50),
      entity_id text,
      old_values jsonb,
      new_values jsonb,
      ip_address varchar(45),
      user_agent text,
      created_at timestamp DEFAULT NOW()
    )
  `;
  console.log('✓ audit_logs');

  // 10. Add password column alias if missing (users has password_hash)
  // Add a password column that mirrors password_hash for compatibility
  try {
    await sql`ALTER TABLE users ADD COLUMN IF NOT EXISTS password varchar(255)`;
    // Copy existing hashes into the new column
    await sql`UPDATE users SET password = password_hash WHERE password IS NULL AND password_hash IS NOT NULL`;
    console.log('✓ users.password column synced from password_hash');
  } catch (e) {
    console.log('  users.password already handled:', e.message);
  }

  // 11. Useful indexes
  await sql`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_token ON refresh_tokens(token)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_evt_user_id ON email_verification_tokens(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_prt_user_id ON password_reset_tokens(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_saved_jobs_user ON saved_jobs(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_audit_user ON audit_logs(user_id)`;
  console.log('✓ indexes');

  console.log('\n✅ Migration complete!');
}

migrate().catch(err => {
  console.error('\n❌ Migration failed:', err.message);
  process.exit(1);
});
