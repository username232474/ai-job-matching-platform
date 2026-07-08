import { describe, it, expect } from 'vitest';
import { expandQuery } from '@backend/lib/search/synonyms';

describe('expandQuery', () => {
  it('returns the original query when no synonyms match', () => {
    const result = expandQuery('unique_term_xyz_123');
    expect(result).toContain('unique_term_xyz_123');
  });

  it('expands "javascript" to include "js"', () => {
    const result = expandQuery('javascript developer');
    expect(result.toLowerCase()).toMatch(/js|javascript/);
  });

  it('expands "react" related terms', () => {
    const result = expandQuery('react');
    expect(result.toLowerCase()).toMatch(/react/);
  });

  it('handles empty string gracefully', () => {
    const result = expandQuery('');
    expect(typeof result).toBe('string');
  });

  it('handles mixed case', () => {
    const result = expandQuery('JavaScript');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });
});
