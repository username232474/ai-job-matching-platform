/** Adds company_name to jobs if missing. Run: node scripts/migrate-day16.mjs */
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '.env.local' });
const sql = neon(process.env.DATABASE_URL);

await sql`
  ALTER TABLE jobs ADD COLUMN IF NOT EXISTS company_name VARCHAR(255)
`;
console.log('Migration complete: company_name on jobs');
