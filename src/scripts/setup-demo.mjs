/**
 * One-command graduation demo setup:
 * - pgvector extension
 * - Demo users (candidate, employer, admin)
 * - Sample jobs + skills
 * - Profile skills + resume stub
 * - Job & profile embeddings for AI search
 *
 * Run: npm run setup:demo
 */
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import { config } from 'dotenv';
import { randomUUID } from 'crypto';

config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);
const DIM = 384;

const DEMO_PASSWORD = 'Demo123!';
const ACCOUNTS = [
  { email: 'candidate@demo.com', name: 'Demo Candidate', role: 'job_seeker' },
  { email: 'employer@demo.com', name: 'Demo Employer', role: 'employer' },
  { email: 'admin@demo.com', name: 'Demo Admin', role: 'admin' },
];

const SEEKER_SKILLS = [
  { name: 'React', proficiency: 'advanced', years: 3 },
  { name: 'TypeScript', proficiency: 'advanced', years: 3 },
  { name: 'Next.js', proficiency: 'intermediate', years: 2 },
  { name: 'Node.js', proficiency: 'intermediate', years: 2 },
  { name: 'PostgreSQL', proficiency: 'intermediate', years: 2 },
];

const JOBS = [
  {
    title: 'Senior Frontend Developer',
    description:
      'Build scalable React and Next.js applications. Work with TypeScript, design systems, and AI-powered features.',
    location: 'Addis Ababa',
    salaryMin: 45000,
    salaryMax: 75000,
    jobType: 'full-time',
    experienceLevel: 'senior',
    skills: ['React', 'TypeScript', 'Next.js', 'CSS'],
  },
  {
    title: 'Full Stack Engineer',
    description:
      'Own end-to-end features using Next.js, Node.js, and PostgreSQL. Integrate semantic search and recommendations.',
    location: 'Remote',
    salaryMin: 50000,
    salaryMax: 85000,
    jobType: 'remote',
    experienceLevel: 'senior',
    skills: ['Next.js', 'PostgreSQL', 'Node.js', 'TypeScript'],
  },
  {
    title: 'Software Engineer',
    description:
      'Develop web platforms for talent matching. Experience with React and REST APIs preferred.',
    location: 'Addis Ababa',
    salaryMin: 30000,
    salaryMax: 55000,
    jobType: 'full-time',
    experienceLevel: 'mid',
    skills: ['React', 'JavaScript', 'Node.js'],
  },
  {
    title: 'DevOps Engineer',
    description: 'CI/CD, Docker, Kubernetes, and cloud infrastructure on AWS.',
    location: 'Remote',
    salaryMin: 40000,
    salaryMax: 70000,
    jobType: 'full-time',
    experienceLevel: 'mid',
    skills: ['Docker', 'Kubernetes', 'AWS'],
  },
  {
    title: 'Data Scientist',
    description: 'Machine learning, Python, SQL, and analytics for hiring intelligence.',
    location: 'Addis Ababa',
    salaryMin: 35000,
    salaryMax: 60000,
    jobType: 'full-time',
    experienceLevel: 'mid',
    skills: ['Python', 'Machine Learning', 'SQL'],
  },
];

function newId(prefix) {
  return `${prefix}_${randomUUID().replace(/-/g, '').slice(0, 24)}`;
}

function simpleEmbedding(text) {
  const vec = new Array(DIM).fill(0);
  const tokens = text.toLowerCase().split(/\W+/).filter(Boolean);
  for (const token of tokens) {
    let h = 0;
    for (let i = 0; i < token.length; i++) {
      h = (h << 5) - h + token.charCodeAt(i);
      h |= 0;
    }
    const idx = Math.abs(h) % DIM;
    vec[idx] += 1;
    vec[(idx + 7) % DIM] += 0.5;
  }
  let norm = 0;
  for (let i = 0; i < DIM; i++) norm += vec[i] * vec[i];
  norm = Math.sqrt(norm) || 1;
  return vec.map((v) => v / norm);
}

function embeddingJson(vector) {
  return JSON.stringify(vector);
}

async function upsertSkill(name) {
  let rows = await sql`SELECT id FROM skills WHERE name ILIKE ${name} LIMIT 1`;
  if (rows.length > 0) return rows[0].id;
  const id = newId('skill');
  await sql`
    INSERT INTO skills (id, name, "createdAt", "updatedAt")
    VALUES (${id}, ${name}, NOW(), NOW())
  `;
  return id;
}

async function ensureUser({ email, name, role }) {
  const existing = await sql`SELECT id, email, role FROM users WHERE email = ${email}`;
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  if (existing.length > 0) {
    await sql`
      UPDATE users SET password = ${hash}, name = ${name}, role = ${role}, "emailVerified" = true, "updatedAt" = NOW()
      WHERE email = ${email}
    `;
    return existing[0].id;
  }

  const userId = newId('usr');
  await sql`
    INSERT INTO users (id, email, password, name, role, "isActive", "emailVerified", "createdAt", "updatedAt")
    VALUES (${userId}, ${email}, ${hash}, ${name}, ${role}, true, true, NOW(), NOW())
  `;
  return userId;
}

async function ensureJobSeekerProfile(userId) {
  let rows = await sql`SELECT id FROM job_seeker_profiles WHERE "userId" = ${userId}`;
  if (rows.length > 0) return rows[0].id;

  const id = newId('jsp');
  const resumeJson = JSON.stringify({
    summary:
      'Full-stack developer with React, TypeScript, and Next.js experience building AI-powered platforms.',
    skills: SEEKER_SKILLS.map((s) => s.name),
    experience: [
      {
        title: 'Software Engineer',
        company: 'Tech Startup',
        years: 3,
        description: 'Built React/Next.js apps and REST APIs.',
      },
    ],
  });

  await sql`
    INSERT INTO job_seeker_profiles (
      id, "userId", bio, location, "profileComplete", "resumeJson", "createdAt", "updatedAt"
    ) VALUES (
      ${id}, ${userId},
      ${'Full-stack developer specializing in React, TypeScript, Next.js, and PostgreSQL.'},
      ${'Addis Ababa'},
      ${85},
      ${resumeJson},
      NOW(), NOW()
    )
  `;
  return id;
}

async function ensureEmployerProfile(userId, companyName) {
  let rows = await sql`SELECT id FROM employer_profiles WHERE "userId" = ${userId}`;
  if (rows.length > 0) return rows[0].id;

  const id = newId('emp');
  await sql`
    INSERT INTO employer_profiles (id, "userId", "companyName", industry, location, "createdAt", "updatedAt")
    VALUES (${id}, ${userId}, ${companyName}, ${'Technology'}, ${'Addis Ababa'}, NOW(), NOW())
  `;
  return id;
}

async function linkSeekerSkills(profileId) {
  for (const sk of SEEKER_SKILLS) {
    const skillId = await upsertSkill(sk.name);
    const exists = await sql`
      SELECT id FROM job_seeker_skills WHERE "jobSeekerId" = ${profileId} AND "skillId" = ${skillId}
    `;
    if (exists.length > 0) continue;
    await sql`
      INSERT INTO job_seeker_skills (id, "jobSeekerId", "skillId", proficiency, "yearsOfExperience", "createdAt", "updatedAt")
      VALUES (${newId('jss')}, ${profileId}, ${skillId}, ${sk.proficiency}, ${sk.years}, NOW(), NOW())
    `;
  }
}

async function seedJobs(employerProfileId) {
  const count = await sql`SELECT COUNT(*)::int as c FROM jobs`;
  if (Number(count[0].c) >= JOBS.length) {
    console.log('Jobs already seeded — refreshing embeddings only.');
    const all = await sql`SELECT id, title, description FROM jobs WHERE "isActive" = true`;
    for (const job of all) {
      const skillRows = await sql`
        SELECT s.name FROM job_skills js JOIN skills s ON s.id = js."skillId" WHERE js."jobId" = ${job.id}
      `;
      const skillText = skillRows.map((r) => r.name).join(', ');
      const text = `${job.title}. ${job.description}. Skills: ${skillText}`;
      const vec = simpleEmbedding(text);
      await sql`UPDATE jobs SET "jobEmbedding" = ${embeddingJson(vec)}, "updatedAt" = NOW() WHERE id = ${job.id}`;
    }
    return;
  }

  for (const job of JOBS) {
    const jobId = newId('job');
    const text = `${job.title}. ${job.description}. Skills: ${job.skills.join(', ')}`;
    const vec = simpleEmbedding(text);

    await sql`
      INSERT INTO jobs (
        id, "employerId", title, description, location,
        "salaryMin", "salaryMax", "jobType", "experienceLevel",
        "isActive", "jobEmbedding", "createdAt", "updatedAt"
      ) VALUES (
        ${jobId}, ${employerProfileId}, ${job.title}, ${job.description}, ${job.location},
        ${job.salaryMin}, ${job.salaryMax}, ${job.jobType}, ${job.experienceLevel},
        true, ${embeddingJson(vec)}, NOW(), NOW()
      )
    `;

    for (const skillName of job.skills) {
      const skillId = await upsertSkill(skillName);
      await sql`
        INSERT INTO job_skills (id, "jobId", "skillId", importance)
        VALUES (${newId('js')}, ${jobId}, ${skillId}, 'must-have')
      `;
    }
    console.log('  Created job:', job.title);
  }
}

async function refreshProfileEmbedding(userId) {
  const profile = await sql`
    SELECT bio, location, "resumeJson" FROM job_seeker_profiles WHERE "userId" = ${userId}
  `;
  const skillRows = await sql`
    SELECT s.name FROM job_seeker_skills jss
    JOIN skills s ON s.id = jss."skillId"
    JOIN job_seeker_profiles jsp ON jsp.id = jss."jobSeekerId"
    WHERE jsp."userId" = ${userId}
  `;
  const skills = skillRows.map((r) => r.name).join(', ');
  const bio = profile[0]?.bio ?? '';
  const resume = profile[0]?.resumeJson ?? '';
  const text = `Bio: ${bio}. Skills: ${skills}. Resume: ${resume}`;
  const vec = simpleEmbedding(text);
  await sql`
    UPDATE job_seeker_profiles SET "profileEmbedding" = ${embeddingJson(vec)}, "updatedAt" = NOW()
    WHERE "userId" = ${userId}
  `;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('DATABASE_URL missing. Run: node scripts/ensure-env.mjs');
    process.exit(1);
  }
  if (!process.env.JWT_SECRET) {
    console.error('JWT_SECRET missing. Run: node scripts/ensure-env.mjs');
    process.exit(1);
  }

  console.log('\n1/5 Enabling pgvector…');
  await sql`CREATE EXTENSION IF NOT EXISTS vector`;
  console.log('   pgvector ready');

  console.log('\n2/5 Creating demo accounts…');
  const ids = {};
  for (const acc of ACCOUNTS) {
    ids[acc.role] = await ensureUser(acc);
    console.log(`   ${acc.email} (${acc.role})`);
  }

  console.log('\n3/5 Profiles & skills…');
  const seekerProfileId = await ensureJobSeekerProfile(ids.job_seeker);
  await linkSeekerSkills(seekerProfileId);
  const employerProfileId = await ensureEmployerProfile(ids.employer, 'MatchAI Labs');
  console.log('   Candidate skills linked');

  console.log('\n4/5 Seeding jobs…');
  await seedJobs(employerProfileId);

  console.log('\n5/5 Generating embeddings…');
  await refreshProfileEmbedding(ids.job_seeker);
  console.log('   Profile embedding stored');

  console.log(`
════════════════════════════════════════════════════════
 Demo setup complete
════════════════════════════════════════════════════════

 Login credentials (password for all): ${DEMO_PASSWORD}

  Job seeker : candidate@demo.com
  Employer   : employer@demo.com
  Admin      : admin@demo.com

 Try:
  1. npm run dev
  2. Login as candidate@demo.com
  3. Dashboard → AI recommendations
  4. Jobs → AI semantic search ON → search "full stack"
  5. Open a job → AI match insights → Apply

 Admin ops: http://localhost:3000/admin
════════════════════════════════════════════════════════
`);
}

main().catch((err) => {
  console.error('Setup failed:', err);
  process.exit(1);
});
