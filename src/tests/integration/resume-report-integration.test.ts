/**
 * Integration Test: Resume Report API Integration
 * 
 * Tests the /api/recommendations/jobs endpoint integration with the resume report page.
 * Verifies:
 * - Response format matches frontend expectations
 * - Match scores display correctly
 * - Empty recommendations are handled gracefully
 * 
 * References Requirements: 4.2, 4.3, 4.4
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { sql } from '@backend/lib/db/client';
import { newId as generateId } from '@backend/lib/db/ids';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'secret';
const API_URL = process.env.API_URL || 'http://localhost:3000';

describe('Resume Report Integration - /api/recommendations/jobs', () => {
  let testUserId: string;
  let testToken: string;
  let createdJobIds: string[] = [];

  beforeAll(async () => {
    // Create test user
    testUserId = generateId();
    const testEmail = `test-resume-report-${Date.now()}@example.com`;

    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (
        ${testUserId},
        ${testEmail},
        'Test User',
        'job_seeker',
        'dummy_hash',
        true
      )
    `;

    // Create job seeker profile with skills
    const profileId = generateId();
    await sql`
      INSERT INTO job_seeker_profiles (id, "userId", bio, location, "resumeUrl")
      VALUES (
        ${profileId},
        ${testUserId},
        'Test bio',
        'Addis Ababa',
        'https://example.com/resume.pdf'
      )
    `;

    // Add skills
    const skill1Id = generateId();
    const skill2Id = generateId();
    await sql`
      INSERT INTO skills (id, name, category)
      VALUES 
        (${skill1Id}, 'JavaScript', 'technical'),
        (${skill2Id}, 'React', 'technical')
      ON CONFLICT (name) DO NOTHING
    `;

    // Link skills to profile
    await sql`
      INSERT INTO job_seeker_skills (id, "jobSeekerId", "skillId")
      SELECT gen_random_uuid(), ${profileId}, id FROM skills WHERE name IN ('JavaScript', 'React')
      ON CONFLICT DO NOTHING
    `;

    // Create test employer
    const employerId = generateId();
    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (
        ${employerId},
        ${'employer-' + testEmail},
        'Test Employer',
        'employer',
        'dummy_hash',
        true
      )
    `;

    const employerProfileId = generateId();
    await sql`
      INSERT INTO employer_profiles (id, "userId", "companyName", industry, website)
      VALUES (
        ${employerProfileId},
        ${employerId},
        'Test Company',
        'Technology',
        'https://testcompany.com'
      )
    `;

    // Create test jobs with matching skills
    for (let i = 1; i <= 3; i++) {
      const jobId = generateId();
      createdJobIds.push(jobId);

      await sql`
        INSERT INTO jobs (
          id, "employerId", title, description, location,
          "salaryMin", "salaryMax", "isActive", company_name
        )
        VALUES (
          ${jobId},
          ${employerProfileId},
          ${`Software Engineer ${i}`},
          'Test job description',
          'Addis Ababa',
          50000,
          100000,
          true,
          'Test Company'
        )
      `;

      // Add required skills to job
      await sql`
        INSERT INTO job_skills ("jobId", "skillId", importance)
        SELECT ${jobId}, id, 'required' FROM skills WHERE name IN ('JavaScript', 'React')
        ON CONFLICT DO NOTHING
      `;
    }

    // Generate auth token
    testToken = jwt.sign(
      { id: testUserId, role: 'job_seeker' },
      SECRET,
      { expiresIn: '1h' }
    );
  });

  afterAll(async () => {
    // Clean up test data
    if (createdJobIds.length > 0) {
      await sql`DELETE FROM job_skills WHERE "jobId" = ANY(${createdJobIds})`;
      await sql`DELETE FROM jobs WHERE id = ANY(${createdJobIds})`;
    }
    await sql`DELETE FROM job_seeker_skills WHERE "jobSeekerId" IN (
      SELECT id FROM job_seeker_profiles WHERE "userId" = ${testUserId}
    )`;
    await sql`DELETE FROM job_seeker_profiles WHERE "userId" = ${testUserId}`;
    await sql`DELETE FROM employer_profiles WHERE "userId" IN (
      SELECT id FROM users WHERE email LIKE ${'employer-%'}
    )`;
    await sql`DELETE FROM users WHERE id = ${testUserId} OR email LIKE ${'employer-%'}`;
  });

  it('should return recommendations in correct format', async () => {
    const response = await fetch(`${API_URL}/api/recommendations/jobs?limit=3`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    // Verify response structure
    expect(data).toHaveProperty('recommendations');
    expect(Array.isArray(data.recommendations)).toBe(true);

    // Verify each recommendation has required fields
    if (data.recommendations.length > 0) {
      const rec = data.recommendations[0];
      expect(rec).toHaveProperty('id');
      expect(rec).toHaveProperty('title');
      expect(rec).toHaveProperty('company');
      expect(rec).toHaveProperty('location');
      expect(rec).toHaveProperty('matchScore');

      // Verify types
      expect(typeof rec.id).toBe('string');
      expect(typeof rec.title).toBe('string');
      expect(typeof rec.company).toBe('string');
      expect(typeof rec.location).toBe('string');
      expect(typeof rec.matchScore).toBe('number');

      // Verify match score range
      expect(rec.matchScore).toBeGreaterThanOrEqual(0);
      expect(rec.matchScore).toBeLessThanOrEqual(100);
    }
  });

  it('should respect limit parameter', async () => {
    const response = await fetch(`${API_URL}/api/recommendations/jobs?limit=2`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    expect(data.recommendations.length).toBeLessThanOrEqual(2);
  });

  it('should handle unauthorized requests', async () => {
    const response = await fetch(`${API_URL}/api/recommendations/jobs?limit=3`);

    expect(response.status).toBe(401);
    const data = await response.json();
    expect(data).toHaveProperty('error');
  });

  it('should return empty array when no matches exist', async () => {
    // Create a user with no matching skills
    const noMatchUserId = generateId();
    const noMatchEmail = `no-match-${Date.now()}@example.com`;

    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (
        ${noMatchUserId},
        ${noMatchEmail},
        'No Match User',
        'job_seeker',
        'dummy_hash',
        true
      )
    `;

    const noMatchProfileId = generateId();
    await sql`
      INSERT INTO job_seeker_profiles (id, "userId", bio, location, "resumeUrl")
      VALUES (
        ${noMatchProfileId},
        ${noMatchUserId},
        'Test bio',
        'Addis Ababa',
        'https://example.com/resume.pdf'
      )
    `;

    const noMatchToken = jwt.sign(
      { id: noMatchUserId, role: 'job_seeker' },
      SECRET,
      { expiresIn: '1h' }
    );

    const response = await fetch(`${API_URL}/api/recommendations/jobs?limit=3`, {
      headers: {
        'Cookie': `auth_token=${noMatchToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();
    expect(data.recommendations).toEqual([]);

    // Clean up
    await sql`DELETE FROM job_seeker_profiles WHERE "userId" = ${noMatchUserId}`;
    await sql`DELETE FROM users WHERE id = ${noMatchUserId}`;
  });

  it('should work with resume report page format expectations', async () => {
    const response = await fetch(`${API_URL}/api/recommendations/jobs?limit=3`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const matchData = await response.json();

    // Simulate resume report page code
    const items = matchData.recommendations ?? matchData.jobs ?? [];
    const topMatches = items.slice(0, 3).map((item: any) => ({
      title: item.job?.title ?? item.title ?? 'Unknown role',
      company: item.job?.companyName ?? item.companyName ?? item.company ?? 'Unknown company',
      location: item.job?.location ?? item.location ?? 'Ethiopia',
      matchScore: Math.min(100, Math.max(0, Math.round(item.matchScore ?? item.score ?? 0))),
      id: item.job?.id ?? item.id ?? '',
    }));

    // Verify mapping works
    expect(Array.isArray(topMatches)).toBe(true);
    if (topMatches.length > 0) {
      const match = topMatches[0];
      expect(match.title).toBeTruthy();
      expect(match.title).not.toBe('Unknown role');
      expect(match.company).toBeTruthy();
      expect(match.company).not.toBe('Unknown company');
      expect(match.location).toBeTruthy();
      expect(match.matchScore).toBeGreaterThanOrEqual(0);
      expect(match.matchScore).toBeLessThanOrEqual(100);
      expect(match.id).toBeTruthy();
    }
  });
});
