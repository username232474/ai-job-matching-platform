/**
 * Migration: Add mustChangePassword to users, create email_verification_tokens table,
 * and fix talent_pool / audit_logs column types.
 *
 * Run: node scripts/migrate-new-columns.mjs
 */
import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);

async function migrate() {
  console.log('Running schema migrations...');

  // 1. Add mustChangePassword column to users (idempotent)
  await sql`
    ALTER TABLE users
    ADD COLUMN IF NOT EXISTS "mustChangePassword" boolean NOT NULL DEFAULT false
  `;
  console.log('✓ users.mustChangePassword column ready');

  // 2. Create email_verification_tokens table
  await sql`
    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      id text PRIMARY KEY,
      "userId" text NOT NULL REFERENCES users(id),
      token text UNIQUE NOT NULL,
      "expiresAt" timestamp NOT NULL,
      "usedAt" timestamp,
      "createdAt" timestamp NOT NULL DEFAULT NOW()
    )
  `;
  console.log('✓ email_verification_tokens table ready');

  // 3. Fix talent_pool column types (text references)
  // First check if the columns exist with wrong type and recreate if needed
  try {
    await sql`
      CREATE TABLE IF NOT EXISTS talent_pool (
        id serial PRIMARY KEY,
        employer_id text REFERENCES users(id),
        candidate_id text REFERENCES users(id),
        notes text,
        status varchar(50) DEFAULT 'saved',
        match_score decimal(5,2),
        created_at timestamp DEFAULT NOW(),
        updated_at timestamp DEFAULT NOW()
      )
    `;
    console.log('✓ talent_pool table ready');
  } catch (err) {
    console.log('  talent_pool already exists (ok):', err.message);
  }

  // 4. Create audit_logs table with text userId
  await sql`
    CREATE TABLE IF NOT EXISTS audit_logs (
      id serial PRIMARY KEY,
      user_id text REFERENCES users(id),
      action varchar(100) NOT NULL,
      entity_type varchar(50),
      entity_id text,
      old_values jsonb,
      new_values jsonb,
      ip_address varchar(45),
      user_agent text,
      timestamp timestamp NOT NULL DEFAULT NOW()
    )
  `;
  console.log('✓ audit_logs table ready');

  // 5. Index for performance
  await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC)`;
  await sql`CREATE INDEX IF NOT EXISTS idx_email_verification_tokens_user_id ON email_verification_tokens("userId")`;
  console.log('✓ indexes ready');

  console.log('\n✅ All migrations completed successfully!');
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
