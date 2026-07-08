import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '.env.local' });
config({ path: '.env' });

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set. Please add it to .env.local');
  process.exit(1);
}

const sql = neon(databaseUrl);

async function runMigration() {
  console.log('Running user_settings table migration...\n');
  
  try {
    // Execute each statement individually, directly without splitting
    console.log('Creating user_settings table...');
    await sql`
      CREATE TABLE IF NOT EXISTS user_settings (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        setting_key TEXT NOT NULL,
        setting_value JSONB NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
        CONSTRAINT unique_user_setting UNIQUE (user_id, setting_key)
      )
    `;
    console.log('✓ Table created\n');

    console.log('Creating index on user_id...');
    await sql`CREATE INDEX IF NOT EXISTS idx_user_settings_user_id ON user_settings(user_id)`;
    console.log('✓ Index created\n');

    console.log('✓ Migration completed successfully!');
    console.log('\nCreated:');
    console.log('  - user_settings table');
    console.log('  - unique constraint on (user_id, setting_key)');
    console.log('  - index on user_id');
    
    process.exit(0);
  } catch (err) {
    console.error('\n✗ Migration failed:', err.message);
    process.exit(1);
  }
}

runMigration();
