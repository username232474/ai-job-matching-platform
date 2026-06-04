import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set in environment variables');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function run() {
  console.log('Running direct database migrations...');
  try {
    // 1. Add emailVerified to users table
    console.log('Adding "emailVerified" column to "users" table...');
    await sql`
      ALTER TABLE "users" 
      ADD COLUMN IF NOT EXISTS "emailVerified" boolean DEFAULT false NOT NULL;
    `;
    console.log('Successfully added "emailVerified" column.');

    // 2. Add resumeJson to job_seeker_profiles table
    console.log('Adding "resumeJson" column to "job_seeker_profiles" table...');
    await sql`
      ALTER TABLE "job_seeker_profiles" 
      ADD COLUMN IF NOT EXISTS "resumeJson" text;
    `;
    console.log('Successfully added "resumeJson" column.');

    // 3. Create saved_searches table
    console.log('Creating "saved_searches" table...');
    await sql`
      CREATE TABLE IF NOT EXISTS "saved_searches" (
        "id" text PRIMARY KEY,
        "userId" text NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
        "name" text NOT NULL,
        "query" text NOT NULL,
        "filters" text,
        "createdAt" timestamp DEFAULT now() NOT NULL
      );
    `;
    console.log('Successfully created "saved_searches" table.');

    console.log('All migrations completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();
