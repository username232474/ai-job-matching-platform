/**
 * Seed complete demo data for testing every page.
 * Safe to re-run.
 */
import { neon } from '@neondatabase/serverless';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const sql = neon(process.env.DATABASE_URL);

console.log('Seeding demo data...\n');

// ── 1. Demo users ──────────────────────────────────────────────────────────
const pw = await bcrypt.hash('demo1234', 10);

for (const [email, name, role] of [
  ['seeker@demo.com',   'Alice Demo',  'job_seeker'],
  ['employer@demo.com', 'Bob Corp',    'employer'],
  ['admin@demo.com',    'Admin User',  'admin'],
]) {
  const existing = await sql`SELECT id FROM users WHERE email = ${email}`;
  if (!existing.length) {
    await sql`INSERT INTO users (email, password_hash, name, role, is_active, created_at, updated_at)
              VALUES (${email}, ${pw}, ${name}, ${role}, true, NOW(), NOW())`;
  }
}
console.log('✓ Demo users (password: demo1234)');

const [seekerRow]   = await sql`SELECT id FROM users WHERE email = 'seeker@demo.com'`;
const [employerRow] = await sql`SELECT id FROM users WHERE email = 'employer@demo.com'`;
const seekerId   = seekerRow.id;
const employerId = employerRow.id;

// ── 2. Job seeker profile ──────────────────────────────────────────────────
const [existJsp] = await sql`SELECT id FROM job_seeker_profiles WHERE user_id = ${seekerId}`;
if (!existJsp) {
  await sql`INSERT INTO job_seeker_profiles (user_id, bio, location, resume_url, created_at, updated_at)
            VALUES (${seekerId}, 'Passionate full-stack developer with 3 years of experience building web apps.', 'Addis Ababa', 'https://example.com/resume.pdf', NOW(), NOW())`;
}
console.log('✓ Job seeker profile');

// ── 3. Employer profile for demo employer ────────────────────────────────
const [existEp] = await sql`SELECT id FROM employer_profiles WHERE user_id = ${employerId}`;
if (!existEp) {
  await sql`INSERT INTO employer_profiles (user_id, company_name, company_description, industry, location, created_at, updated_at)
            VALUES (${employerId}, 'TechCorp Ethiopia', 'Leading software company in East Africa.', 'Technology', 'Addis Ababa', NOW(), NOW())`;
}

// Also create profiles for any employer users that don't have one
const noProfileEmployers = await sql`
  SELECT u.id, u.name FROM users u
  LEFT JOIN employer_profiles ep ON ep.user_id = u.id
  WHERE u.role = 'employer' AND ep.id IS NULL
`;
for (const emp of noProfileEmployers) {
  await sql`INSERT INTO employer_profiles (user_id, company_name, created_at, updated_at)
            VALUES (${emp.id}, ${emp.name}, NOW(), NOW())`;
}
console.log(`✓ Employer profiles (created ${noProfileEmployers.length + (!existEp ? 1 : 0)} new)`);

// Get employer profile id
const [epRow] = await sql`SELECT id FROM employer_profiles WHERE user_id = ${employerId}`;
const empProfileId = epRow.id;

// ── 4. Skills ──────────────────────────────────────────────────────────────
const skillNames = ['JavaScript','TypeScript','React','Node.js','Python','PostgreSQL','Git','Docker','AWS','CSS','HTML','REST APIs','GraphQL','Redis','Next.js','React Native','System Design','CI/CD'];
for (const name of skillNames) {
  const ex = await sql`SELECT id FROM skills WHERE name ILIKE ${name} LIMIT 1`;
  if (!ex.length) await sql`INSERT INTO skills (name) VALUES (${name})`;
}
const allSkills = await sql`SELECT id, name FROM skills`;
const skillMap = Object.fromEntries(allSkills.map(s => [s.name, s.id]));
console.log('✓ Skills seeded');

// ── 5. User skills for demo seeker ────────────────────────────────────────
for (const name of ['JavaScript','TypeScript','React','Node.js','PostgreSQL','Git','CSS','HTML']) {
  const sid = skillMap[name];
  if (sid) {
    const ex = await sql`SELECT id FROM user_skills WHERE user_id = ${seekerId} AND skill_id = ${sid}`;
    if (!ex.length) await sql`INSERT INTO user_skills (user_id, skill_id) VALUES (${seekerId}, ${sid})`;
  }
}
console.log('✓ Seeker skills assigned');

// ── 6. Jobs ────────────────────────────────────────────────────────────────
const jobDefs = [
  { title:'Senior Full-Stack Developer', desc:'Build scalable web apps with React and Node.js. Lead a team of 3 developers. Experience with PostgreSQL required.', location:'Addis Ababa', type:'full-time', level:'senior', smin:80000, smax:120000, skills:['JavaScript','TypeScript','React','Node.js','PostgreSQL','Git'] },
  { title:'React Frontend Engineer', desc:'Develop beautiful UI components and user experiences using React and TypeScript.', location:'Addis Ababa', type:'full-time', level:'mid', smin:50000, smax:80000, skills:['JavaScript','TypeScript','React','CSS','HTML'] },
  { title:'Backend Python Developer', desc:'Build REST APIs and data pipelines with Python and PostgreSQL.', location:'Remote', type:'remote', level:'mid', smin:60000, smax:90000, skills:['Python','PostgreSQL','REST APIs','Docker'] },
  { title:'Junior JavaScript Developer', desc:'Entry-level position for a developer passionate about web development.', location:'Addis Ababa', type:'full-time', level:'entry', smin:25000, smax:40000, skills:['JavaScript','HTML','CSS','Git'] },
  { title:'DevOps Engineer', desc:'Manage CI/CD pipelines, Docker containers and AWS infrastructure for production systems.', location:'Addis Ababa', type:'full-time', level:'senior', smin:90000, smax:140000, skills:['Docker','AWS','Git','CI/CD'] },
  { title:'Full-Stack Next.js Developer', desc:'Build modern web applications using Next.js, TypeScript and PostgreSQL.', location:'Addis Ababa', type:'full-time', level:'mid', smin:55000, smax:85000, skills:['Next.js','TypeScript','React','PostgreSQL'] },
  { title:'Data Engineer', desc:'Build data pipelines and analytics infrastructure using Python, PostgreSQL and Redis.', location:'Remote', type:'remote', level:'mid', smin:70000, smax:100000, skills:['Python','PostgreSQL','Redis'] },
  { title:'Mobile Developer (React Native)', desc:'Build cross-platform mobile apps using React Native and TypeScript.', location:'Addis Ababa', type:'full-time', level:'mid', smin:55000, smax:85000, skills:['React Native','TypeScript','JavaScript','REST APIs'] },
  { title:'GraphQL API Developer', desc:'Design and build GraphQL APIs with Node.js and PostgreSQL.', location:'Remote', type:'remote', level:'senior', smin:75000, smax:110000, skills:['GraphQL','Node.js','PostgreSQL','TypeScript'] },
  { title:'System Design Architect', desc:'Lead system design for scalable enterprise applications.', location:'Addis Ababa', type:'full-time', level:'senior', smin:100000, smax:160000, skills:['System Design','AWS','Docker','PostgreSQL'] },
];

const jobIds = [];
for (const j of jobDefs) {
  let [existing] = await sql`SELECT id FROM jobs WHERE title = ${j.title} AND employer_id = ${empProfileId} LIMIT 1`;
  if (!existing) {
    [existing] = await sql`
      INSERT INTO jobs (employer_id, title, description, location, job_type, experience_level, salary_min, salary_max, is_active, created_at, updated_at)
      VALUES (${empProfileId}, ${j.title}, ${j.desc}, ${j.location}, ${j.type}, ${j.level}, ${j.smin}, ${j.smax}, true, NOW(), NOW())
      RETURNING id
    `;
  }
  jobIds.push(existing.id);
  // Job skills
  for (const sname of j.skills) {
    const sid = skillMap[sname];
    if (sid) {
      const ex = await sql`SELECT id FROM job_skills WHERE job_id = ${existing.id} AND skill_id = ${sid}`;
      if (!ex.length) {
        await sql`INSERT INTO job_skills (job_id, skill_id, importance) VALUES (${existing.id}, ${sid}, 'must-have')`.catch(()=>{});
      }
    }
  }
}
console.log(`✓ ${jobIds.length} jobs with skills seeded`);

// ── 7. Applications ────────────────────────────────────────────────────────
const appData = [
  { jIdx:0, status:'applied',     cover:'I am very excited about this Senior Full-Stack role. I have 3 years of React and Node.js experience.' },
  { jIdx:1, status:'reviewed',    cover:'Strong interest in frontend development. TypeScript is my main language.' },
  { jIdx:2, status:'shortlisted', cover:'Backend development is my passion. I have worked with Python and PostgreSQL for 2 years.' },
  { jIdx:5, status:'rejected',    cover:'I would love to work with Next.js professionally.' },
];
for (const a of appData) {
  const jid = jobIds[a.jIdx];
  if (!jid) continue;
  const ex = await sql`SELECT id FROM applications WHERE job_id = ${jid} AND seeker_id = ${seekerId}`;
  if (!ex.length) {
    await sql`INSERT INTO applications (job_id, seeker_id, status, cover_letter, applied_at, updated_at)
              VALUES (${jid}, ${seekerId}, ${a.status}, ${a.cover}, NOW() - (random()*7 || ' days')::interval, NOW())`;
  }
}
console.log('✓ Applications seeded');

// ── 8. Saved jobs ──────────────────────────────────────────────────────────
for (const jIdx of [3, 4, 6]) {
  const jid = jobIds[jIdx];
  if (!jid) continue;
  const ex = await sql`SELECT id FROM saved_jobs WHERE user_id = ${seekerId} AND job_id = ${jid}`;
  if (!ex.length) await sql`INSERT INTO saved_jobs (user_id, job_id, created_at) VALUES (${seekerId}, ${jid}, NOW())`;
}
console.log('✓ Saved jobs seeded');

// ── 9. Notifications ──────────────────────────────────────────────────────
const existing_notifs = await sql`SELECT COUNT(*) as c FROM notifications WHERE user_id = ${seekerId}`;
if (Number(existing_notifs[0].c) < 3) {
  await sql`INSERT INTO notifications (user_id, type, title, message, is_read, created_at) VALUES
    (${seekerId}, 'job_match',          'New Job Match!',           'Senior Full-Stack Developer at TechCorp matches your profile 87%', false, NOW()),
    (${seekerId}, 'application_status', 'Application Reviewed',     'Your application for React Frontend Engineer was reviewed.',        false, NOW() - INTERVAL '2 hours'),
    (${seekerId}, 'job_match',          'Remote Opportunity',       'Backend Python Developer (Remote) matches your skills.',            true,  NOW() - INTERVAL '1 day'),
    (${seekerId}, 'application_status', 'Shortlisted!',             'Congratulations! You were shortlisted for Backend Python Developer.', false, NOW() - INTERVAL '3 hours'),
    (${employerId},'new_candidate',     'New Application Received', 'Alice Demo applied for Senior Full-Stack Developer.',               false, NOW())`;
}
console.log('✓ Notifications seeded');

// ── 10. Work experience ────────────────────────────────────────────────────
const existExp = await sql`SELECT COUNT(*) as c FROM work_experiences WHERE user_id = ${seekerId}`;
if (Number(existExp[0].c) < 2) {
  await sql`INSERT INTO work_experiences (user_id, company, position, description, start_date, end_date, current) VALUES
    (${seekerId}, 'Startup Ethiopia', 'Junior Developer', 'Built web apps with React and Node.js. Worked on e-commerce platform.', '2022-01-01', '2023-06-01', false),
    (${seekerId}, 'FreelanceDev', 'Full-Stack Freelancer', 'Developed platforms for local businesses using React, Node.js and PostgreSQL.', '2023-07-01', NULL, true)`;
}
console.log('✓ Work experience seeded');

// ── 11. Education ─────────────────────────────────────────────────────────
const existEdu = await sql`SELECT COUNT(*) as c FROM education WHERE user_id = ${seekerId}`;
if (Number(existEdu[0].c) < 1) {
  await sql`INSERT INTO education (user_id, institution, degree, field, start_date, end_date, current)
            VALUES (${seekerId}, 'Addis Ababa University', 'BSc', 'Computer Science', '2018-09-01', '2022-06-01', false)`;
}
console.log('✓ Education seeded');

// ── 12. Saved searches ────────────────────────────────────────────────────
const existSS = await sql`SELECT COUNT(*) as c FROM saved_searches WHERE user_id = ${seekerId}`;
if (Number(existSS[0].c) < 2) {
  await sql`INSERT INTO saved_searches (user_id, name, query, filters, created_at) VALUES
    (${seekerId}, 'React Jobs Addis', 'React developer', '{"location":"Addis Ababa"}', NOW()),
    (${seekerId}, 'Remote Python',    'Python developer', '{"jobType":"remote"}',      NOW())`;
}
console.log('✓ Saved searches seeded');

// ── 13. Talent pool ───────────────────────────────────────────────────────
const existTp = await sql`SELECT COUNT(*) as c FROM talent_pool WHERE employer_id = ${employerId}`;
if (Number(existTp[0].c) < 1) {
  await sql`INSERT INTO talent_pool (employer_id, candidate_id, notes, status, match_score, created_at)
            VALUES (${employerId}, ${seekerId}, 'Strong React and Node.js skills, very promising.', 'saved', 87.5, NOW())`;
}
console.log('✓ Talent pool seeded');

// ── 14. Recommendation events (behavioral data) ───────────────────────────
for (const jIdx of [0, 1, 5]) {
  const jid = jobIds[jIdx];
  if (!jid) continue;
  const ex = await sql`SELECT id FROM recommendation_events WHERE user_id = ${seekerId} AND job_id = ${jid} LIMIT 1`;
  if (!ex.length) {
    await sql`INSERT INTO recommendation_events (user_id, job_id, event_type, created_at)
              VALUES (${seekerId}, ${jid}, 'click', NOW())`.catch(()=>{});
  }
}
console.log('✓ Recommendation events seeded');

// ── Final summary ─────────────────────────────────────────────────────────
const final = await sql`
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
    (SELECT COUNT(*) FROM work_experiences) as work_experiences,
    (SELECT COUNT(*) FROM talent_pool) as talent_pool
`;
console.log('\n📊 Final DB state:');
Object.entries(final[0]).forEach(([k,v]) => console.log(`   ${k}: ${v}`));

console.log(`
✅ All demo data seeded!

Test accounts (all use password: demo1234):
  👤 Job Seeker:  seeker@demo.com
  🏢 Employer:    employer@demo.com
  🔧 Admin:       admin@demo.com

Existing accounts also work:
  test@example.com / password123
`);
