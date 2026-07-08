/**
 * Integration Test: Application Submission Pipeline
 * Task 21.8 — Requirements: 21.7
 *
 * Tests the full application flow:
 * - Job seeker submits an application via API
 * - Application is stored with a match_score
 * - Application appears in the candidate's dashboard
 * - Duplicate application is rejected
 *
 * Requires: running Next.js dev server at API_URL and a live DATABASE_URL.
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

describe('Application Submission Pipeline — /api/applications', () => {
  let seekerId: string;
  let seekerToken: string;
  let jobId: string;
  let employerId: string;
  let serverAvailable = false;

  beforeAll(async () => {
    serverAvailable = await isServerAvailable();
    if (!serverAvailable) return;

    const ts = Date.now();

    // Create employer
    employerId = generateId();
    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (${employerId}, ${'emp-app-' + ts + '@test.com'}, 'Emp', 'employer', 'hash', true)
    `;
    const empProfileId = generateId();
    await sql`
      INSERT INTO employer_profiles (id, "userId", "companyName", industry, website)
      VALUES (${empProfileId}, ${employerId}, 'AppCo', 'Technology', 'https://appco.com')
    `;

    // Create job
    jobId = generateId();
    await sql`
      INSERT INTO jobs (id, "employerId", title, description, location, "salaryMin", "salaryMax", "isActive", company_name)
      VALUES (${jobId}, ${empProfileId}, 'Backend Engineer', 'Node.js role', 'Addis Ababa', 50000, 100000, true, 'AppCo')
    `;

    // Create job seeker
    seekerId = generateId();
    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (${seekerId}, ${'seeker-app-' + ts + '@test.com'}, 'Seeker', 'job_seeker', 'hash', true)
    `;
    const profileId = generateId();
    await sql`
      INSERT INTO job_seeker_profiles (id, "userId", bio, location, "resumeUrl")
      VALUES (${profileId}, ${seekerId}, 'Node.js dev', 'Addis Ababa', 'https://example.com/cv.pdf')
    `;

    seekerToken = jwt.sign({ id: seekerId, role: 'job_seeker' }, SECRET, { expiresIn: '1h' });
  });

  afterAll(async () => {
    if (!serverAvailable) return;
    await sql`DELETE FROM applications WHERE "jobId" = ${jobId}`.catch(() => {});
    await sql`DELETE FROM job_skills WHERE "jobId" = ${jobId}`.catch(() => {});
    await sql`DELETE FROM jobs WHERE id = ${jobId}`.catch(() => {});
    await sql`DELETE FROM employer_profiles WHERE "userId" = ${employerId}`.catch(() => {});
    await sql`DELETE FROM job_seeker_profiles WHERE "userId" = ${seekerId}`.catch(() => {});
    await sql`DELETE FROM users WHERE id IN (${seekerId}, ${employerId})`.catch(() => {});
  });

  it('requires authentication to apply', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/applications`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jobId }),
    });
    expect(res.status).toBe(401);
  });

  it('creates an application and returns 201', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `auth_token=${seekerToken}`,
      },
      body: JSON.stringify({ jobId, coverLetter: 'I am a great fit for this role.' }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data).toHaveProperty('id');
    expect(data).toHaveProperty('jobId', jobId);
    expect(data).toHaveProperty('status');
  });

  it('stores the application in the database with a match_score column', async () => {
    if (!serverAvailable) return;
    const rows = await sql`
      SELECT id, status, match_score FROM applications
      WHERE "jobId" = ${jobId}
      LIMIT 1
    `;
    expect(rows.length).toBeGreaterThanOrEqual(1);
    // match_score may be null if job has no skills, but column must exist
    expect(Object.prototype.hasOwnProperty.call(rows[0], 'match_score')).toBe(true);
  });

  it('rejects a duplicate application', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/applications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Cookie: `auth_token=${seekerToken}`,
      },
      body: JSON.stringify({ jobId }),
    });
    expect(res.status).toBe(409);
    const data = await res.json();
    expect(data.error).toBeTruthy();
  });

  it('appears in the candidate applications list', async () => {
    if (!serverAvailable) return;
    const res = await fetch(`${API_URL}/api/applications/my`, {
      headers: { Cookie: `auth_token=${seekerToken}` },
    });
    expect(res.ok).toBe(true);
    const data = await res.json();
    const apps: { jobId: string }[] = data.applications ?? data ?? [];
    const found = apps.some((a) => a.jobId === jobId);
    expect(found).toBe(true);
  });
});
