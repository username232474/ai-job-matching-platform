const { drizzle } = require('drizzle-orm/postgres-js');
const { migrate } = require('drizzle-orm/postgres-js/migrator');
const postgres = require('postgres');
const fs = require('fs');
const path = require('path');

const connectionString = "postgresql://neondb_owner:npg_s1v0PgQuU5x@ep-dark-lab-al4xLbfx-pooler.c-3.eu-central-1.aws.neon.tech/neondb?sslmode=require";

async function push() {
  console.log('Connecting to database...');
  const sql = postgres(connectionString, { max: 1 });
  const db = drizzle(sql);
  
  console.log('Reading migration file...');
  const migrationSQL = fs.readFileSync(path.join(__dirname, 'drizzle/0000_bizarre_talon.sql'), 'utf8');
  
  console.log('Running migration...');
  await sql.unsafe(migrationSQL);
  
  console.log('✅ Database schema pushed successfully!');
  await sql.end();
}

push().catch(console.error);
