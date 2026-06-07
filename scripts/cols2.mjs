import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const sql = neon(process.env.DATABASE_URL);
for (const t of ['work_experiences','education','job_seeker_profiles','recommendation_events','job_skills','saved_jobs']) {
  const cols = await sql`SELECT column_name FROM information_schema.columns WHERE table_name = ${t} ORDER BY ordinal_position`;
  console.log(`${t}: ${cols.map(c=>c.column_name).join(', ')}`);
}
