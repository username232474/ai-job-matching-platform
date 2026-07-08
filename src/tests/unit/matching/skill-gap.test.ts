/**
 * Unit Tests: Skill gap analysis service
 * Task 21.6 — Requirements: 21.5
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock DB and skills queries before importing the service
vi.mock('@backend/lib/db/client', () => ({
  sql: vi.fn().mockResolvedValue([]),
}));
vi.mock('@backend/lib/skills/queries', () => ({
  getUserSkillNames: vi.fn().mockResolvedValue(['React', 'TypeScript']),
}));

import { SkillGapAnalysisService } from '@backend/lib/ai/skill-gap-analysis';
import { sql } from '@backend/lib/db/client';
import { getUserSkillNames } from '@backend/lib/skills/queries';

const mockSql = sql as ReturnType<typeof vi.fn>;
const mockGetUserSkillNames = getUserSkillNames as ReturnType<typeof vi.fn>;

describe('SkillGapAnalysisService', () => {
  let service: SkillGapAnalysisService;

  beforeEach(() => {
    service = new SkillGapAnalysisService();
    vi.clearAllMocks();
    // Default: user has React and TypeScript
    mockGetUserSkillNames.mockResolvedValue(['React', 'TypeScript']);
    // Default: sql returns no job skills
    mockSql.mockResolvedValue([]);
  });

  // ── analyzeSkillGap (job-specific mode) ──────────────────────────────────

  describe('analyzeSkillGap — job-specific mode', () => {
    it('returns empty results when job has no required skills', async () => {
      mockSql.mockResolvedValue([]);
      const result = await service.analyzeSkillGap('user-1', 'job-1');
      expect(result.missingSkills).toEqual([]);
      expect(result.strongSkills).toEqual([]);
      expect(result.overallMatchScore).toBe(0);
    });

    it('identifies skills the user has as strongSkills', async () => {
      mockSql.mockResolvedValue([
        { name: 'React', importance: 'required' },
        { name: 'TypeScript', importance: 'required' },
        { name: 'GraphQL', importance: 'nice-to-have' },
      ]);
      const result = await service.analyzeSkillGap('user-1', 'job-1');
      expect(result.strongSkills).toContain('React');
      expect(result.strongSkills).toContain('TypeScript');
    });

    it('identifies missing skills correctly', async () => {
      mockSql.mockResolvedValue([
        { name: 'React', importance: 'required' },
        { name: 'Python', importance: 'required' },
        { name: 'Docker', importance: 'nice-to-have' },
      ]);
      const result = await service.analyzeSkillGap('user-1', 'job-1');
      expect(result.missingSkills).toContain('Python');
      expect(result.missingSkills).toContain('Docker');
      expect(result.missingSkills).not.toContain('React');
    });

    it('calculates overallMatchScore between 0 and 1', async () => {
      mockSql.mockResolvedValue([
        { name: 'React', importance: 'required' },
        { name: 'Python', importance: 'required' },
      ]);
      const result = await service.analyzeSkillGap('user-1', 'job-1');
      expect(result.overallMatchScore).toBeGreaterThanOrEqual(0);
      expect(result.overallMatchScore).toBeLessThanOrEqual(1);
    });

    it('returns overallMatchScore of 1 when all skills match', async () => {
      mockSql.mockResolvedValue([
        { name: 'React', importance: 'required' },
        { name: 'TypeScript', importance: 'required' },
      ]);
      const result = await service.analyzeSkillGap('user-1', 'job-1');
      // Both React and TypeScript are in the user's skills → full match
      expect(result.overallMatchScore).toBeCloseTo(1, 5);
      expect(result.missingSkills).toHaveLength(0);
    });

    it('returns overallMatchScore of 0 when no skills match', async () => {
      mockGetUserSkillNames.mockResolvedValue([]);
      mockSql.mockResolvedValue([
        { name: 'Python', importance: 'required' },
        { name: 'Java', importance: 'required' },
      ]);
      const result = await service.analyzeSkillGap('user-1', 'job-1');
      expect(result.overallMatchScore).toBe(0);
    });
  });

  // ── analyzeMarketSkillGap (market mode) ──────────────────────────────────

  describe('analyzeMarketSkillGap — market mode', () => {
    it('returns missing skills with demand counts', async () => {
      // sql returns aggregated market skill rows
      mockSql.mockResolvedValue([
        { name: 'Python', demand: 5 },
        { name: 'Docker', demand: 3 },
        { name: 'Kubernetes', demand: 2 },
      ]);

      const result = await service.analyzeMarketSkillGap('user-1');
      expect(result.missing).toHaveLength(3);
      expect(result.missing[0]).toHaveProperty('name');
      expect(result.missing[0]).toHaveProperty('demand');
    });

    it('ranks missing skills by demand descending', async () => {
      // The service trusts DB ORDER BY — return rows pre-sorted
      mockSql.mockResolvedValue([
        { name: 'Python', demand: 5 },
        { name: 'Docker', demand: 3 },
        { name: 'Kubernetes', demand: 2 },
      ]);

      const result = await service.analyzeMarketSkillGap('user-1');
      const demands = result.missing.map((s: { demand: number }) => s.demand);
      for (let i = 1; i < demands.length; i++) {
        expect(demands[i - 1]).toBeGreaterThanOrEqual(demands[i]);
      }
    });

    it('returns empty array when no market skills are missing', async () => {
      mockSql.mockResolvedValue([]);
      const result = await service.analyzeMarketSkillGap('user-1');
      expect(result.missing).toHaveLength(0);
    });

    it('demand values are numbers, not strings', async () => {
      mockSql.mockResolvedValue([
        { name: 'Python', demand: 5 },
      ]);
      const result = await service.analyzeMarketSkillGap('user-1');
      expect(typeof result.missing[0].demand).toBe('number');
    });
  });
});
