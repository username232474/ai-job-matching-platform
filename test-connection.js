const { neon } = require('@neondatabase/serverless');

const connectionString = "postgresql://neondb_owner:npg_s1vOpGqUuT5x@ep-dark-lab-al4xlbfx-pooler.c-3.eu-central-1.aws.neon.tech/neondb?sslmode=require";

async function test() {
  try {
    console.log('📡 Testing pooled connection...');
    const sql = neon(connectionString);
    const result = await sql`SELECT version() as pg_version, now() as current_time`;
    console.log('✅ SUCCESS! Connected to PostgreSQL!');
    console.log('📊 Version:', result[0].pg_version);
    console.log('⏰ Time:', result[0].current_time);
    
    // Also test if pgvector is available
    const vectorTest = await sql`SELECT * FROM pg_extension WHERE extname = 'vector'`;
    if (vectorTest.length > 0) {
      console.log('✅ pgvector extension is enabled!');
    } else {
      console.log('⚠️  pgvector not yet enabled. Run: CREATE EXTENSION vector;');
    }
  } catch (error) {
    console.error('❌ FAILED:', error.message);
  }
}

test();
