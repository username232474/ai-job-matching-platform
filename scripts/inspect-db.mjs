import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
config({ path: '.env.local' });
const sql = neon(process.env.DATABASE_URL);

const cols = await sql`
  SELECT column_name FROM information_schema.columns
  WHERE table_name = 'job_seeker_skills' ORDER BY ordinal_position
`;
console.log('job_seeker_skills:', cols.map((c) => c.column_name).join(', '));

const jsp = await sql`SELECT id, "userId" FROM job_seeker_profiles LIMIT 2`;
console.log('job_seeker_profiles:', jsp);
