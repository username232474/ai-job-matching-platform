import { readFileSync } from 'fs';
import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, '../..');

dotenv.config({ path: join(projectRoot, '.env.local') });

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

async function runMigration(migrationFile) {
  const client = await pool.connect();
  
  try {
    console.log(`\n🔄 Running migration: ${migrationFile}`);
    
    // Read the migration file
    const migrationPath = join(projectRoot, 'src/backend/db/migrations', migrationFile);
    const sql = readFileSync(migrationPath, 'utf-8');
    
    // Execute the migration
    await client.query(sql);
    
    console.log(`✅ Migration completed successfully: ${migrationFile}\n`);
  } catch (error) {
    console.error(`❌ Migration failed: ${migrationFile}`);
    console.error(`Error: ${error.message}\n`);
    throw error;
  } finally {
    client.release();
  }
}

async function main() {
  const migrationFile = process.argv[2];
  
  if (!migrationFile) {
    console.error('❌ Please provide a migration file name');
    console.error('Usage: node src/scripts/run-migration.mjs <migration-file.sql>');
    process.exit(1);
  }
  
  try {
    await runMigration(migrationFile);
    await pool.end();
    process.exit(0);
  } catch (error) {
    await pool.end();
    process.exit(1);
  }
}

main();
