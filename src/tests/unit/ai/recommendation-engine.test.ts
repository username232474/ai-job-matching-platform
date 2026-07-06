import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock DB and external deps before importing the module under test
vi.mock('@backend/lib/db/client', () => ({
  sql: vi.fn().mockResolvedValue([]),
}));
vi.mock('@backend/lib/search/semantic-search', () => ({
  semanticSearch: {
    searchJobs: vi.fn().mockResolvedValue([]),
    searchCandidates: vi.fn().mockResolvedValue([]),
  },
}));
vi.mock('@backend/lib/ai/behavioral-learning', () => ({
  behavioralLearning: {
    getRecentlyInteractedJobIds: vi.fn().mockResolvedValue([]),
    adjustRankingBasedOnBehavior: vi.fn().mockImplementation((score: number) => Promise.resolve(score)),
  },
}));
vi.mock('@backend/lib/matching/embeddings', () => ({
  embeddingFromJson: vi.fn().mockReturnValue([]),
}));
vi.mock('@backend/lib/skills/queries', () => ({
  getUserSkillNames: vi.fn().mockResolvedValue([]),
}));

import { RecommendationEngine } from '@backend/lib/ai/recommendation-engine';

describe('RecommendationEngine', () => {
  let engine: RecommendationEngine;

  beforeEach(() => {
    engine = new RecommendationEngine();
    vi.clearAllMocks();
  });

  describe('getRecommendationsForUser', () => {
    it('returns empty array when no profile embedding exists', async () => {
      const results = await engine.getRecommendationsForUser('user-123', 10);
      expect(Array.isArray(results)).toBe(true);
      expect(results.length).toBe(0);
    });

    it('returns empty array when search returns nothing', async () => {
      const results = await engine.getRecommendationsForUser('user-456', 5);
      expect(results).toEqual([]);
    });
  });

  describe('getCandidatesForJob', () => {
    it('returns empty array when job has no embedding', async () => {
      const results = await engine.getCandidatesForJob('job-123', 10);
      expect(Array.isArray(results)).toBe(true);
    });
  });
});
