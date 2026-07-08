import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@backend/lib/db/client', () => ({
  sql: vi.fn().mockResolvedValue([]),
}));
vi.mock('@backend/lib/skills/queries', () => ({
  getUserSkillNames: vi.fn().mockResolvedValue(['React', 'TypeScript', 'Node.js']),
}));

import { SkillGapAnalysisService } from '@backend/lib/ai/skill-gap-analysis';

describe('SkillGapAnalysisService', () => {
  let service: SkillGapAnalysisService;

  beforeEach(() => {
    service = new SkillGapAnalysisService();
    vi.clearAllMocks();
  });

  it('returns empty results when job has no skills', async () => {
    const result = await service.analyzeSkillGap('user-1', 'job-1');
    expect(result.missingSkills).toEqual([]);
    expect(result.strongSkills).toEqual([]);
    expect(result.overallMatchScore).toBe(0);
  });

  it('classifies matched skills as strongSkills', async () => {
    const { sql } = await import('@backend/lib/db/client');
    (sql as ReturnType<typeof vi.fn>).mockResolvedValueOnce([
      { name: 'React', importance: 'required' },
      { name: 'TypeScript', importance: 'required' },
      { name: 'Python', importance: 'nice-to-have' },
    ]);

    const result = await service.analyzeSkillGap('user-1', 'job-1');
    expect(result.strongSkills).toContain('React');
    expect(result.strongSkills).toContain('TypeScript');
    expect(result.missingSkills).toContain('Python');
  });

  it('calculates overallMatchScore between 0 and 1', async () => {
    const result = await service.analyzeSkillGap('user-1', 'job-1');
    expect(result.overallMatchScore).toBeGreaterThanOrEqual(0);
    expect(result.overallMatchScore).toBeLessThanOrEqual(1);
  });
});
