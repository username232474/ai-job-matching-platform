import { neon } from '@neondatabase/serverless';
import * as dotenv from 'dotenv';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Get the directory name of the current module
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: '.env' });
dotenv.config({ path: '.env.local' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set in environment variables');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function run() {
  console.log('Running match_score migration...');
  try {
    // Read the migration file
    const migrationPath = join(__dirname, '../backend/db/migrations/002_add_match_score_to_applications.sql');
    const migrationSQL = readFileSync(migrationPath, 'utf8');
    
    console.log('Adding "match_score" column to "applications" table...');
    
    // Execute migration statements directly
    await sql`ALTER TABLE applications ADD COLUMN IF NOT EXISTS match_score DECIMAL(5,2)`;
    
    await sql`CREATE INDEX IF NOT EXISTS idx_applications_match_score ON applications(match_score) WHERE match_score IS NOT NULL`;
    
    console.log('Successfully added "match_score" column to applications table.');
    
    // Verify the column was added
    const result = await sql`
      SELECT column_name, data_type, numeric_precision, numeric_scale
      FROM information_schema.columns
      WHERE table_name = 'applications' AND column_name = 'match_score'
    `;
    
    if (result.length > 0) {
      console.log('Verification successful! Column details:', result[0]);
    } else {
      console.warn('Warning: Column was not found in verification check.');
    }
    
    console.log('Migration completed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

run();
