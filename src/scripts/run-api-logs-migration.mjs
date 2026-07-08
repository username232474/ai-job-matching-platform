import { Pool } from 'pg';
import * as dotenv from 'dotenv';
import dns from 'dns';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

// Force IPv4-first DNS resolution (mirrors db/client.ts behaviour)
dns.setDefaultResultOrder('ipv4first');

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  console.error('DATABASE_URL is not set in environment variables');
  process.exit(1);
}

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: { rejectUnauthorized: false },
});

async function run() {
  const client = await pool.connect();
  console.log('Running api_request_logs migration...');
  try {
    await client.query('BEGIN');

    console.log('Creating api_request_logs table...');
    await client.query(`
      CREATE TABLE IF NOT EXISTS "api_request_logs" (
        "id" serial PRIMARY KEY NOT NULL,
        "method" varchar(10) NOT NULL,
        "path" text NOT NULL,
        "status_code" integer NOT NULL,
        "duration_ms" integer NOT NULL,
        "user_id" text,
        "ip_address" varchar(45),
        "timestamp" timestamp DEFAULT now() NOT NULL
      )
    `);
    console.log('✓ Table created');

    console.log('Creating indexes...');
    await client.query(`
      CREATE INDEX IF NOT EXISTS "idx_api_request_logs_timestamp"
      ON "api_request_logs"("timestamp" DESC)
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS "idx_api_request_logs_path"
      ON "api_request_logs"("path")
    `);
    await client.query(`
      CREATE INDEX IF NOT EXISTS "idx_api_request_logs_status"
      ON "api_request_logs"("status_code")
    `);
    console.log('✓ Indexes created');

    await client.query('COMMIT');
    console.log('\n✓ Migration completed successfully!');
    console.log('Created:');
    console.log('  - api_request_logs table (id, method, path, status_code, duration_ms, user_id, ip_address, timestamp)');
    console.log('  - idx_api_request_logs_timestamp (timestamp DESC)');
    console.log('  - idx_api_request_logs_path (path)');
    console.log('  - idx_api_request_logs_status (status_code)');

    process.exit(0);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error('\n✗ Migration failed:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

run();
