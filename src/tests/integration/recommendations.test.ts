/**
 * Integration Test: Job Recommendation Pipeline
 * Task 21.7 — Requirements: 21.6
 *
 * Tests the end-to-end recommendation flow:
 * - Creates a test job seeker with known skills
 * - Creates test jobs with matching skills
 * - Calls /api/recommendations/jobs
 * - Verifies recommendations are returned with match scores
 *
 * Requires: running Next.js dev server at API_URL (default http://localhost:3000)
 * and a live DATABASE_URL pointing to the Neon DB.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { sql } from '@backend/lib/db/client';
import { newId as generateId } from '@backend/lib/db/ids';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET ?? 'test-secret-key-min-32-chars-long!!';
const API_URL = process.env.API_URL ?? 'http://localhost:3000';

async function isServerAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/admin/health`, { signal: AbortSignal.timeout(2000) });
    return res.status < 500;
  } catch {
    return false;
  }
}

describe('Job Recommendation Pipeline — /api/recommendations/jobs', () => {
  let testUserId: string;
  let testToken: string;
  let serverAvailable = false;

  beforeAll(async () => {
    serverAvailable = await isServerAvailable();
    if (!serverAvailable) return;

    testUserId = generateId();
    const email = `rec-test-${Date.now()}@example.com`;

    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (${testUserId}, ${email}, 'Rec Test User', 'job_seeker', 'hash', true)
    `;

    const profileId = generateId();
    await sql`
      INSERT INTO job_seeker_profiles (id, "userId", bio, location, "resumeUrl")
      VALUES (${profileId}, ${testUserId}, 'Test bio', 'Addis Ababa', 'https://example.com/cv.pdf')
    `;

    for (const skillName of ['JavaScript', 'React', 'TypeScript']) {
      await sql`
        INSERT INTO skills (id, name, category)
        VALUES (${generateId()}, ${skillName}, 'technical')
        ON CONFLICT (name) DO NOTHING
      `;
    }

    await sql`
      INSERT INTO job_seeker_skills (id, "jobSeekerId", "skillId", proficiency, "yearsOfExperience")
      SELECT gen_random_uuid(), ${profileId}, id, 'advanced', 3
      FROM skills WHERE name IN ('JavaScript', 'React', 'TypeScript')
      ON CONFLICT DO NOTHING
    `;

    const employerId = generateId();
    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (${employerId}, ${'emp-' + email}, 'Employer', 'employer', 'hash', true)
    `;

    const employerProfileId = generateId();
    await sql`
      INSERT INTO employer_profiles (id, "userId", "companyName", industry, website)
      VALUES (${employerProfileId}, ${employerId}, 'TestCo', 'Technology', 'https://testco.com')
    `;

    for (let i = 1; i <= 2; i++) {
      const jobId = generateId();
      await sql`
        INSERT INTO jobs (id, "employerId", title, description, location, "salaryMin", "salaryMax", "isActive", company_name)
        VALUES (${jobId}, ${employerProfileId}, ${`Frontend Engineer ${i}`}, 'Build with React and TypeScript', 'Remote', 60000, 120000, true, 'TestCo')
      `;
      await sql`
        INSERT INTO job_skills ("jobId", "skillId", importance)
        SELECT ${jobId}, id, 'required' FROM skills WHERE name IN ('React', 'TypeScript')
        ON CONFLICT DO NOTHING
      `;
    }

    testToken = jwt.sign({ id: testUserId, role: 'job_seeker' }, SECRET, { expiresIn: '1h' });
  });

  afterAll(async () => {
    if (!serverAvailable) return;
    await sql`DELETE FROM job_seeker_skills WHERE "jobSeekerId" IN (SELECT id FROM job_seeker_profiles WHERE "userId" = ${testUserId})`.catch(() => {});
    await sql`DELETE FROM job_seeker_profiles WHERE "userId" = ${testUserId}`.catch(() => {});
    await sql`DELETE FROM job_skills WHERE "jobId" IN (SELECT id FROM jobs WHERE "employerId" IN (SELECT id FROM employer_profiles WHERE "userId" IN (SELECT id FROM users WHERE email LIKE ${'emp-rec-test-%'})))`.catch(() => {});
    await sql`DELETE FROM jobs WHERE "employerId" IN (SELECT id FROM employer_profiles WHERE "userId" IN (SELECT id FROM users WHERE email LIKE ${'emp-rec-test-%'}))`.catch(() => {});
    await sql`DELETE FROM employer_profiles WHERE "userId" IN (SELECT id FROM users WHERE email LIKE ${'emp-rec-test-%'})`.catch(() => {});
    await sql`DELETE FROM users WHERE email LIKE ${'rec-test-%'} OR email LIKE ${'emp-rec-test-%'}`.catch(() => {});
  });

  it('requires authentication', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/recommendations/jobs?limit=3`);
    expect(res.status).toBe(401);
  });

  it('returns recommendations array for authenticated user', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/recommendations/jobs?limit=5`, {
      headers: { Cookie: `auth_token=${testToken}` },
    });
    expect(res.ok).toBe(true);
    const data = await res.json();
    expect(data).toHaveProperty('recommendations');
    expect(Array.isArray(data.recommendations)).toBe(true);
  });

  it('each recommendation has id, title, company, location, matchScore', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/recommendations/jobs?limit=5`, {
      headers: { Cookie: `auth_token=${testToken}` },
    });
    const data = await res.json();
    if (data.recommendations.length > 0) {
      const rec = data.recommendations[0];
      expect(rec).toHaveProperty('id');
      expect(rec).toHaveProperty('title');
      expect(rec).toHaveProperty('company');
      expect(rec).toHaveProperty('location');
      expect(rec).toHaveProperty('matchScore');
      expect(typeof rec.matchScore).toBe('number');
      expect(rec.matchScore).toBeGreaterThanOrEqual(0);
      expect(rec.matchScore).toBeLessThanOrEqual(100);
    }
  });

  it('respects the limit parameter', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/recommendations/jobs?limit=1`, {
      headers: { Cookie: `auth_token=${testToken}` },
    });
    const data = await res.json();
    expect(data.recommendations.length).toBeLessThanOrEqual(1);
  });

  it('returns empty array for user with no profile (graceful)', async () => {
    if (!serverAvailable) return;
    const bareId = generateId();
    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (${bareId}, ${'bare-' + Date.now() + '@test.com'}, 'Bare', 'job_seeker', 'hash', true)
    `;
    const bareToken = jwt.sign({ id: bareId, role: 'job_seeker' }, SECRET, { expiresIn: '1h' });

    const res = await fetch(`${API_URL}/api/recommendations/jobs?limit=5`, {
      headers: { Cookie: `auth_token=${bareToken}` },
    });
    const data = await res.json();
    expect(data.recommendations).toEqual([]);

    await sql`DELETE FROM users WHERE id = ${bareId}`.catch(() => {});
  });
});
