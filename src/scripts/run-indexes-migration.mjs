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
  console.log('Running performance indexes migration (004_add_performance_indexes.sql)...\n');

  const indexes = [
    {
      name: 'idx_jobs_employer_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_jobs_employer_id ON jobs("employerId")`,
    },
    {
      name: 'idx_applications_job_seeker_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_applications_job_seeker_id ON applications("jobSeekerId")`,
    },
    {
      name: 'idx_applications_job_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications("jobId")`,
    },
    {
      name: 'idx_job_seeker_profiles_user_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_job_seeker_profiles_user_id ON job_seeker_profiles("userId")`,
    },
    {
      name: 'idx_employer_profiles_user_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_employer_profiles_user_id ON employer_profiles("userId")`,
    },
    {
      name: 'idx_notifications_user_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications("userId")`,
    },
    {
      name: 'idx_saved_jobs_job_seeker_id',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_saved_jobs_job_seeker_id ON saved_jobs("jobSeekerId")`,
    },
    {
      name: 'idx_applications_seeker_status',
      statement: () => sql`CREATE INDEX IF NOT EXISTS idx_applications_seeker_status ON applications("jobSeekerId", status)`,
    },
  ];

  const created = [];
  const failed = [];

  for (const index of indexes) {
    try {
      await index.statement();
      console.log(`  ✓ ${index.name}`);
      created.push(index.name);
    } catch (err) {
      console.error(`  ✗ ${index.name}: ${err.message}`);
      failed.push({ name: index.name, error: err.message });
    }
  }

  // Verify indexes exist in pg_indexes
  console.log('\nVerifying indexes in database...');
  try {
    const indexNames = indexes.map(i => i.name);
    const result = await sql`
      SELECT indexname, tablename
      FROM pg_indexes
      WHERE indexname = ANY(${indexNames})
      ORDER BY tablename, indexname
    `;
    console.log(`\nFound ${result.length} of ${indexes.length} indexes in pg_indexes:`);
    for (const row of result) {
      console.log(`  • ${row.indexname} ON ${row.tablename}`);
    }
  } catch (err) {
    console.warn('Warning: Could not verify indexes via pg_indexes:', err.message);
  }

  if (failed.length === 0) {
    console.log('\n✓ Migration completed successfully!');
    console.log(`  ${created.length} indexes created/confirmed.`);
    process.exit(0);
  } else {
    console.error(`\n✗ Migration completed with ${failed.length} error(s).`);
    for (const f of failed) {
      console.error(`  - ${f.name}: ${f.error}`);
    }
    process.exit(1);
  }
}

runMigration();
