const { neon } = require('@neondatabase/serverless');

const connectionString = "postgresql://neondb_owner:npg_s1v0PgQuU5x@ep-dark-lab-al4xLbfx-pooler.c-3.eu-central-1.aws.neon.tech/neondb?sslmode=require";

async function verify() {
  const sql = neon(connectionString);
  
  // Check all tables
  const tables = await sql`
    SELECT table_name 
    FROM information_schema.tables 
    WHERE table_schema = 'public'
    ORDER BY table_name;
  `;
  
  console.log('📊 Tables in database:');
  tables.forEach(t => console.log(`  ✅ ${t.table_name}`));
  console.log(`\n📈 Total tables: ${tables.length}/10`);
  
  // Check if pgvector extension is enabled
  const vectorExt = await sql`
    SELECT * FROM pg_extension WHERE extname = 'vector';
  `;
  
  if (vectorExt.length > 0) {
    console.log('✅ pgvector extension is ENABLED!');
  } else {
    console.log('⚠️  pgvector extension NOT found. Enabling now...');
    await sql`CREATE EXTENSION IF NOT EXISTS vector;`;
    console.log('✅ pgvector extension has been enabled!');
  }
  
  // Check vector column type support
  const vectorSupport = await sql`
    SELECT typname FROM pg_type WHERE typname = 'vector';
  `;
  
  if (vectorSupport.length > 0) {
    console.log('✅ Vector data type is available for AI embeddings!');
  }
}

verify().catch(console.error);
