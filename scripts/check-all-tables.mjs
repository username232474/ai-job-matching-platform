import { neon } from '@neondatabase/serverless';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
const sql = neon(process.env.DATABASE_URL);

const tables = await sql`
  SELECT table_name FROM information_schema.tables
  WHERE table_schema = 'public' ORDER BY table_name
`;
console.log('All tables:', tables.map(t => t.table_name).join(', '));
console.log('');

const counts = await sql`
  SELECT 
    (SELECT COUNT(*) FROM users) as users,
    (SELECT COUNT(*) FROM jobs) as jobs,
    (SELECT COUNT(*) FROM applications) as applications,
    (SELECT COUNT(*) FROM notifications) as notifications,
    (SELECT COUNT(*) FROM saved_jobs) as saved_jobs,
    (SELECT COUNT(*) FROM employer_profiles) as employer_profiles,
    (SELECT COUNT(*) FROM job_seeker_profiles) as job_seeker_profiles,
    (SELECT COUNT(*) FROM skills) as skills,
    (SELECT COUNT(*) FROM user_skills) as user_skills,
    (SELECT COUNT(*) FROM job_skills) as job_skills,
    (SELECT COUNT(*) FROM refresh_tokens) as refresh_tokens,
    (SELECT COUNT(*) FROM work_experiences) as work_experiences,
    (SELECT COUNT(*) FROM education) as education
`;
const r = counts[0];
Object.entries(r).forEach(([k,v]) => console.log(`  ${k}: ${v}`));
