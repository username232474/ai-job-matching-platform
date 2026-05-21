/**
 * Seed sample jobs for Day 9-16 demo. Run: node scripts/seed-jobs.mjs
 * Requires DATABASE_URL in .env.local
 */
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';

config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);

const SAMPLES = [
  {
    title: 'Frontend Developer',
    company: 'TechFlow Ethiopia',
    description: 'Build React and Next.js applications with TypeScript.',
    location: 'Addis Ababa',
    salaryMin: 25000,
    salaryMax: 45000,
    jobType: 'full-time',
    experienceLevel: 'mid',
    skills: ['React', 'TypeScript', 'CSS'],
  },
  {
    title: 'Full Stack Engineer',
    company: 'MatchAI Labs',
    description: 'Next.js APIs, PostgreSQL, and AI matching features.',
    location: 'Remote',
    salaryMin: 35000,
    salaryMax: 60000,
    jobType: 'remote',
    experienceLevel: 'senior',
    skills: ['Next.js', 'PostgreSQL', 'Node.js'],
  },
];

async function main() {
  const employers = await sql`SELECT id FROM users WHERE role = 'employer' LIMIT 1`;
  let employerId = employers[0]?.id;
  if (!employerId) {
    const created = await sql`
      INSERT INTO users (email, password_hash, name, role, is_active)
      VALUES ('employer@demo.com', 'seed', 'Demo Employer', 'employer', true)
      RETURNING id
    `;
    employerId = created[0].id;
  }

  const count = await sql`SELECT COUNT(*)::int as c FROM jobs`;
  if (Number(count[0].c) > 0) {
    console.log('Jobs already exist, skip seed.');
    return;
  }

  for (const job of SAMPLES) {
    const row = await sql`
      INSERT INTO jobs (employer_id, title, company_name, description, location,
        salary_min, salary_max, job_type, experience_level, is_active)
      VALUES (${employerId}, ${job.title}, ${job.company}, ${job.description}, ${job.location},
        ${job.salaryMin}, ${job.salaryMax}, ${job.jobType}, ${job.experienceLevel}, true)
      RETURNING id
    `;
    const jobId = row[0].id;
    for (const skillName of job.skills) {
      let skill = await sql`SELECT id FROM skills WHERE name ILIKE ${skillName}`;
      if (skill.length === 0) {
        skill = await sql`INSERT INTO skills (name) VALUES (${skillName}) RETURNING id`;
      }
      await sql`
        INSERT INTO job_skills (job_id, skill_id, importance)
        VALUES (${jobId}, ${skill[0].id}, 'must-have')
      `;
    }
    console.log('Created job:', job.title);
  }
  console.log('Seed complete.');
}

main().catch(console.error);
