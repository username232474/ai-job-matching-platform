/**
 * Unit Tests: Match scoring utilities
 * Task 21.4 — Requirements: 21.3
 */

import { describe, it, expect } from 'vitest';
import {
  cosineSimilarity,
  toMatchScore,
  skillOverlapToScore,
} from '@backend/lib/matching/similarity';
import { buildSkillGapReport } from '@backend/lib/matching/skill-gap';

// ─── cosineSimilarity ────────────────────────────────────────────────────────

describe('cosineSimilarity', () => {
  it('returns 1 for identical non-zero vectors', () => {
    const v = [0.5, 0.3, 0.8];
    expect(cosineSimilarity(v, v)).toBeCloseTo(1, 5);
  });

  it('returns 0 for orthogonal vectors', () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0, 5);
  });

  it('returns 0 for empty vectors', () => {
    expect(cosineSimilarity([], [])).toBe(0);
  });

  it('returns 0 for zero-norm vectors', () => {
    expect(cosineSimilarity([0, 0, 0], [0, 0, 0])).toBe(0);
  });

  it('returns 0 for mismatched-length vectors', () => {
    expect(cosineSimilarity([1, 2], [1, 2, 3])).toBe(0);
  });

  it('is commutative', () => {
    const a = [0.1, 0.9, 0.3];
    const b = [0.7, 0.2, 0.6];
    expect(cosineSimilarity(a, b)).toBeCloseTo(cosineSimilarity(b, a), 10);
  });
});

// ─── toMatchScore ────────────────────────────────────────────────────────────

describe('toMatchScore', () => {
  it('maps low similarity (≤ 0.10) to 0%', () => {
    expect(toMatchScore(0.0)).toBe(0);
    expect(toMatchScore(0.05)).toBe(0);
    expect(toMatchScore(0.10)).toBe(0);
  });

  it('maps high similarity (≥ 0.65) to 100%', () => {
    expect(toMatchScore(0.65)).toBe(100);
    expect(toMatchScore(0.9)).toBe(100);
    expect(toMatchScore(1.0)).toBe(100);
  });

  it('maps mid similarity to a sensible percentage', () => {
    const score = toMatchScore(0.375); // midpoint of calibration range
    expect(score).toBeGreaterThan(0);
    expect(score).toBeLessThan(100);
  });

  it('always returns an integer', () => {
    [0, 0.2, 0.4, 0.6, 0.8, 1.0].forEach((sim) => {
      expect(Number.isInteger(toMatchScore(sim))).toBe(true);
    });
  });

  it('is monotonically non-decreasing', () => {
    const sims = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.65, 1.0];
    for (let i = 1; i < sims.length; i++) {
      expect(toMatchScore(sims[i])).toBeGreaterThanOrEqual(toMatchScore(sims[i - 1]));
    }
  });
});

// ─── skillOverlapToScore ─────────────────────────────────────────────────────

describe('skillOverlapToScore', () => {
  it('returns 100 for perfect overlap (ratio = 1)', () => {
    expect(skillOverlapToScore(1)).toBe(100);
  });

  it('returns 0 for no overlap (ratio = 0)', () => {
    expect(skillOverlapToScore(0)).toBe(0);
  });

  it('returns 50 for half overlap', () => {
    expect(skillOverlapToScore(0.5)).toBe(50);
  });

  it('clamps values above 1 to 100', () => {
    expect(skillOverlapToScore(1.5)).toBe(100);
  });

  it('clamps negative values to 0', () => {
    expect(skillOverlapToScore(-0.3)).toBe(0);
  });
});

// ─── buildSkillGapReport ─────────────────────────────────────────────────────

describe('buildSkillGapReport', () => {
  const jobSkills = [
    { name: 'React', importance: 'required' },
    { name: 'TypeScript', importance: 'required' },
    { name: 'GraphQL', importance: 'nice-to-have' },
    { name: 'Docker', importance: 'nice-to-have' },
  ];

  const allUserSkills = [
    { name: 'React', proficiency: 'advanced' },
    { name: 'TypeScript', proficiency: 'intermediate' },
    { name: 'GraphQL', proficiency: 'beginner' },
  ];

  it('classifies all required skills as matched when user has them', async () => {
    const report = await buildSkillGapReport('job-1', jobSkills, allUserSkills, null, null);
    const matchedNames = report.matched.map((s) => s.skill);
    expect(matchedNames).toContain('React');
    expect(matchedNames).toContain('TypeScript');
    expect(matchedNames).toContain('GraphQL');
  });

  it('classifies missing skills correctly', async () => {
    const report = await buildSkillGapReport('job-1', jobSkills, allUserSkills, null, null);
    const missingNames = report.missing.map((s) => s.skill);
    expect(missingNames).toContain('Docker');
    expect(missingNames).not.toContain('React');
  });

  it('returns 0% match score when no skills overlap', async () => {
    const noMatchUser = [{ name: 'COBOL', proficiency: 'advanced' }];
    const report = await buildSkillGapReport('job-2', jobSkills, noMatchUser, null, null);
    expect(report.matchScore).toBe(0);
    expect(report.missing.length).toBe(jobSkills.length);
  });

  it('returns 100% match score when all skills match', async () => {
    const perfectUser = jobSkills.map((s) => ({ name: s.name, proficiency: 'advanced' }));
    const report = await buildSkillGapReport('job-3', jobSkills, perfectUser, null, null);
    expect(report.matchScore).toBe(100);
    expect(report.missing.length).toBe(0);
  });

  it('uses embedding similarity when vectors provided', async () => {
    // Provide identical embeddings — should yield a high match score
    const vec = new Array(384).fill(0);
    vec[0] = 1; // unit vector
    const report = await buildSkillGapReport('job-4', jobSkills, allUserSkills, vec, vec);
    // cosineSimilarity([1,0,...],[1,0,...]) = 1 → toMatchScore(1) = 100
    expect(report.matchScore).toBe(100);
  });

  it('includes estimatedWeeksToClose based on missing skill count', async () => {
    const report = await buildSkillGapReport('job-5', jobSkills, allUserSkills, null, null);
    expect(report.estimatedWeeksToClose).toBe(report.missing.length * 2);
  });

  it('handles empty job skills list', async () => {
    const report = await buildSkillGapReport('job-6', [], allUserSkills, null, null);
    expect(report.matchScore).toBe(0);
    expect(report.matched).toHaveLength(0);
    expect(report.missing).toHaveLength(0);
  });

  it('handles partial string matches', async () => {
    const partialUser = [{ name: 'TypeScripting', proficiency: 'intermediate' }];
    const report = await buildSkillGapReport('job-7', [{ name: 'TypeScript', importance: 'required' }], partialUser, null, null);
    // 'TypeScripting' includes 'TypeScript' → partial match
    expect(report.partial.length + report.matched.length).toBeGreaterThan(0);
    expect(report.missing.length).toBe(0);
  });
});
