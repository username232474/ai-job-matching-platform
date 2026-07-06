import { describe, it, expect } from 'vitest';
import { hybridScore, keywordScore } from '@backend/lib/search/ranking';

describe('hybridScore', () => {
  it('combines semantic, keyword, and behavioral scores with correct weights', () => {
    const result = hybridScore({
      semantic: 0.8,
      keyword: 0.6,
      behavioral: 0.4,
      weights: { semantic: 0.65, keyword: 0.25, behavioral: 0.1 },
    });
    // 0.8*0.65 + 0.6*0.25 + 0.4*0.1 = 0.52 + 0.15 + 0.04 = 0.71
    expect(result).toBeCloseTo(0.71, 2);
  });

  it('returns 0 when all inputs are 0', () => {
    const result = hybridScore({
      semantic: 0,
      keyword: 0,
      behavioral: 0,
      weights: { semantic: 0.65, keyword: 0.25, behavioral: 0.1 },
    });
    expect(result).toBe(0);
  });

  it('clamps result to [0, 1]', () => {
    const result = hybridScore({
      semantic: 1,
      keyword: 1,
      behavioral: 1,
      weights: { semantic: 0.65, keyword: 0.25, behavioral: 0.1 },
    });
    expect(result).toBeLessThanOrEqual(1);
    expect(result).toBeGreaterThanOrEqual(0);
  });

  it('weights sum to 1.0 for the default formula', () => {
    const weights = { semantic: 0.65, keyword: 0.25, behavioral: 0.1 };
    const sum = weights.semantic + weights.keyword + weights.behavioral;
    expect(sum).toBeCloseTo(1.0, 5);
  });
});

describe('keywordScore', () => {
  it('returns 1 for exact match', () => {
    const score = keywordScore('react developer', 'react developer');
    expect(score).toBe(1);
  });

  it('returns > 0 for partial match', () => {
    const score = keywordScore('react', 'Senior React Developer with TypeScript experience');
    expect(score).toBeGreaterThan(0);
  });

  it('returns 0 for no match', () => {
    const score = keywordScore('python machine learning', 'Frontend React Developer');
    expect(score).toBe(0);
  });

  it('is case-insensitive', () => {
    const a = keywordScore('React', 'react developer');
    const b = keywordScore('react', 'React Developer');
    expect(a).toBe(b);
  });
});
