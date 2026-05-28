/**
 * Seed sample jobs. Run: npm run db:seed
 */
import { neon } from '@neondatabase/serverless';
import { config } from 'dotenv';
import { randomUUID } from 'crypto';

function newId(prefix) {
  return `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 24)}`;
}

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
  const users = await sql`SELECT id, name FROM users LIMIT 1`;
  if (users.length === 0) {
    console.log('Register a user first, then re-run: npm run db:seed');
    return;
  }
  const userId = users[0].id;
  let empProfile = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${userId}`;
  if (empProfile.length === 0) {
    const empId = newId('emp');
    await sql`
      INSERT INTO employer_profiles (id, "userId", "companyName", "createdAt", "updatedAt")
      VALUES (${empId}, ${userId}, 'Demo Company', NOW(), NOW())
    `;
    empProfile = [{ id: empId }];
  }
  const employerId = empProfile[0].id;

  const count = await sql`SELECT COUNT(*)::int as c FROM jobs`;
  if (Number(count[0].c) > 0) {
    console.log('Jobs already exist — skip seed.');
    return;
  }

  for (const job of SAMPLES) {
    const jobId = newId('job');
    await sql`
      INSERT INTO jobs (
        id, "employerId", title, company_name, description, location,
        "salaryMin", "salaryMax", "jobType", "experienceLevel", "isActive", "updatedAt"
      ) VALUES (
        ${jobId}, ${employerId}, ${job.title}, ${job.company}, ${job.description}, ${job.location},
        ${job.salaryMin}, ${job.salaryMax}, ${job.jobType}, ${job.experienceLevel}, true, NOW()
      )
    `;
    for (const skillName of job.skills) {
      let skill = await sql`SELECT id FROM skills WHERE name ILIKE ${skillName}`;
      if (skill.length === 0) {
        const sid = newId('skill');
        await sql`
          INSERT INTO skills (id, name, "createdAt", "updatedAt")
          VALUES (${sid}, ${skillName}, NOW(), NOW())
        `;
        skill = [{ id: sid }];
      }
      await sql`
        INSERT INTO job_skills (id, "jobId", "skillId", importance)
        VALUES (${newId('js')}, ${jobId}, ${skill[0].id}, 'must-have')
      `;
    }
    console.log('Created:', job.title);
  }
  console.log('Seed complete.');
}

main().catch(console.error);
