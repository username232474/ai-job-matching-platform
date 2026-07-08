/**
 * Integration Test: Market-wide Skill Gap Analysis
 * 
 * Tests the /api/matching/skill-gap?jobId=market endpoint for market-wide analysis.
 * Verifies:
 * - Market mode analyzes skills across all active jobs
 * - Missing skills are ranked by demand (number of jobs)
 * - User's existing skills are excluded from results
 * - Response format matches frontend expectations
 * 
 * References Requirements: 7.1, 7.2, 7.3, 7.4
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { sql } from '@backend/lib/db/client';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';

function generateId(): string {
  return randomUUID().replace(/-/g, '').slice(0, 24);
}

const SECRET = process.env.JWT_SECRET || 'secret';
const API_URL = process.env.API_URL || 'http://localhost:3000';

describe('Skill Gap Market Mode - /api/matching/skill-gap?jobId=market', () => {
  let testUserId: string;
  let testToken: string;
  let createdJobIds: string[] = [];
  let createdSkillIds: string[] = [];
  let employerId: string;
  let employerProfileId: string;

  beforeAll(async () => {
    // Create test user
    testUserId = generateId();
    const testEmail = `test-market-gap-${Date.now()}@example.com`;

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

    // Create job seeker profile with some skills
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

    // Create skills - user has JavaScript and React, missing Python, TypeScript, Node.js
    const skillsData = [
      { name: 'JavaScript', hasSkill: true },
      { name: 'React', hasSkill: true },
      { name: 'Python', hasSkill: false },
      { name: 'TypeScript', hasSkill: false },
      { name: 'Node.js', hasSkill: false },
    ];

    for (const { name, hasSkill } of skillsData) {
      const skillId = generateId();
      createdSkillIds.push(skillId);

      await sql`
        INSERT INTO skills (id, name, category)
        VALUES (${skillId}, ${name}, 'technical')
        ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
        RETURNING id
      `;

      // Get the actual skill ID (in case it already existed)
      const [skill] = await sql`SELECT id FROM skills WHERE name = ${name}`;
      const actualSkillId = skill.id as string;

      if (hasSkill) {
        await sql`
          INSERT INTO job_seeker_skills (id, "jobSeekerId", "skillId", proficiency, "yearsOfExperience")
          VALUES (gen_random_uuid(), ${profileId}, ${actualSkillId}, 'advanced', 3)
          ON CONFLICT DO NOTHING
        `;
      }
    }

    // Create test employer
    employerId = generateId();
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

    employerProfileId = generateId();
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

    // Create 3 active jobs with different skill requirements
    // Job 1: requires Python (1 job)
    // Job 2: requires Python and TypeScript (2 jobs for Python, 1 for TypeScript)
    // Job 3: requires TypeScript and Node.js (2 jobs for TypeScript, 1 for Node.js)
    const jobSkills = [
      ['Python'],
      ['Python', 'TypeScript'],
      ['TypeScript', 'Node.js'],
    ];

    for (let i = 0; i < 3; i++) {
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
          ${`Test Job ${i + 1}`},
          'Test job description',
          'Addis Ababa',
          50000,
          100000,
          true,
          'Test Company'
        )
      `;

      // Add skills to job
      for (const skillName of jobSkills[i]) {
        const [skill] = await sql`SELECT id FROM skills WHERE name = ${skillName}`;
        if (skill) {
          await sql`
            INSERT INTO job_skills ("jobId", "skillId", importance)
            VALUES (${jobId}, ${skill.id}, 'required')
            ON CONFLICT DO NOTHING
          `;
        }
      }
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
    await sql`DELETE FROM employer_profiles WHERE "userId" = ${employerId}`;
    await sql`DELETE FROM users WHERE id IN (${testUserId}, ${employerId})`;
  });

  it('should accept jobId=market without 404 error', async () => {
    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    expect(response.status).not.toBe(404);
  });

  it('should return missing skills with demand count', async () => {
    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    // Verify response structure
    expect(data).toHaveProperty('missing');
    expect(Array.isArray(data.missing)).toBe(true);

    // Verify each missing skill has name and demand
    if (data.missing.length > 0) {
      const skill = data.missing[0];
      expect(skill).toHaveProperty('name');
      expect(skill).toHaveProperty('demand');
      expect(typeof skill.name).toBe('string');
      expect(typeof skill.demand).toBe('number');
      expect(skill.demand).toBeGreaterThan(0);
    }
  });

  it('should exclude user existing skills from missing list', async () => {
    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    // User has JavaScript and React - these should NOT be in missing list
    const missingSkillNames = data.missing.map((s: any) => s.name.toLowerCase());
    expect(missingSkillNames).not.toContain('javascript');
    expect(missingSkillNames).not.toContain('react');
  });

  it('should rank skills by demand (job count)', async () => {
    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    // Verify skills are sorted by demand descending
    if (data.missing.length > 1) {
      for (let i = 0; i < data.missing.length - 1; i++) {
        expect(data.missing[i].demand).toBeGreaterThanOrEqual(data.missing[i + 1].demand);
      }
    }

    // Python should have demand of 2 (in 2 jobs)
    // TypeScript should have demand of 2 (in 2 jobs)
    // Node.js should have demand of 1 (in 1 job)
    const pythonSkill = data.missing.find((s: any) => s.name === 'Python');
    const typescriptSkill = data.missing.find((s: any) => s.name === 'TypeScript');
    const nodejsSkill = data.missing.find((s: any) => s.name === 'Node.js');

    if (pythonSkill) expect(pythonSkill.demand).toBe(2);
    if (typescriptSkill) expect(typescriptSkill.demand).toBe(2);
    if (nodejsSkill) expect(nodejsSkill.demand).toBe(1);
  });

  it('should work with resume report page format expectations', async () => {
    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const gapData = await response.json();

    // Simulate resume report page code
    const missingSkills = (gapData.missing ?? []).slice(0, 8).map((s: any) => ({
      name: typeof s === 'string' ? s : s.name,
      demand: s.demand ?? 1,
    }));

    // Verify mapping works
    expect(Array.isArray(missingSkills)).toBe(true);
    if (missingSkills.length > 0) {
      const skill = missingSkills[0];
      expect(skill.name).toBeTruthy();
      expect(typeof skill.name).toBe('string');
      expect(skill.demand).toBeGreaterThanOrEqual(1);
    }
  });

  it('should handle unauthorized requests', async () => {
    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`);

    expect(response.status).toBe(401);
    const data = await response.json();
    expect(data).toHaveProperty('error');
  });

  it('should only analyze active jobs', async () => {
    // Create an inactive job with a unique skill
    const inactiveJobId = generateId();
    const uniqueSkillId = generateId();
    const uniqueSkillName = `UniqueSkill-${Date.now()}`;

    await sql`
      INSERT INTO skills (id, name, category)
      VALUES (${uniqueSkillId}, ${uniqueSkillName}, 'technical')
      ON CONFLICT (name) DO NOTHING
    `;

    const [skill] = await sql`SELECT id FROM skills WHERE name = ${uniqueSkillName}`;

    await sql`
      INSERT INTO jobs (
        id, "employerId", title, description, location, 
        "salaryMin", "salaryMax", "isActive", company_name
      )
      VALUES (
        ${inactiveJobId},
        ${employerProfileId},
        'Inactive Job',
        'Test job description',
        'Addis Ababa',
        50000,
        100000,
        false,
        'Test Company'
      )
    `;

    await sql`
      INSERT INTO job_skills ("jobId", "skillId", importance)
      VALUES (${inactiveJobId}, ${skill.id}, 'required')
      ON CONFLICT DO NOTHING
    `;

    const response = await fetch(`${API_URL}/api/matching/skill-gap?jobId=market`, {
      headers: {
        'Cookie': `auth_token=${testToken}`,
      },
    });

    expect(response.ok).toBe(true);
    const data = await response.json();

    // The unique skill from inactive job should NOT appear in missing skills
    const missingSkillNames = data.missing.map((s: any) => s.name);
    expect(missingSkillNames).not.toContain(uniqueSkillName);

    // Clean up
    await sql`DELETE FROM job_skills WHERE "jobId" = ${inactiveJobId}`;
    await sql`DELETE FROM jobs WHERE id = ${inactiveJobId}`;
    await sql`DELETE FROM skills WHERE id = ${uniqueSkillId}`;
  });
});
