import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config({ path: '.env' });

const sql = neon(process.env.DATABASE_URL!);

async function enablePgvector() {
  try {
    console.log('Enabling pgvector extension...');
    await sql`CREATE EXTENSION IF NOT EXISTS vector;`;
    console.log('pgvector extension enabled successfully!');
  } catch (error) {
    console.error('Error enabling pgvector:', error);
    process.exit(1);
  }
}

enablePgvector();
