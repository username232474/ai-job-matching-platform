import { describe, it, expect, beforeEach } from 'vitest';
import { calculateMatch } from '@/lib/ai/matching';

describe('Semantic Search & Matching', () => {
  describe('calculateMatch', () => {
    it('should calculate perfect match when all skills match', () => {
      const userSkills = ['JavaScript', 'React', 'TypeScript', 'Node.js'];
      const jobSkills = ['JavaScript', 'React', 'TypeScript', 'Node.js'];
      
      const result = calculateMatch(userSkills, jobSkills);
      
      expect(result.score).toBeGreaterThan(90);
      expect(result.matched).toEqual(userSkills);
      expect(result.missing).toHaveLength(0);
    });

    it('should calculate low match when no skills match', () => {
      const userSkills = ['Python', 'Django', 'Flask'];
      const jobSkills = ['JavaScript', 'React', 'TypeScript'];
      
      const result = calculateMatch(userSkills, jobSkills);
      
      expect(result.score).toBeLessThan(30);
      expect(result.matched).toHaveLength(0);
      expect(result.missing).toEqual(jobSkills);
    });

    it('should calculate partial match with some overlapping skills', () => {
      const userSkills = ['JavaScript', 'React', 'Python'];
      const jobSkills = ['JavaScript', 'React', 'TypeScript', 'Node.js'];
      
      const result = calculateMatch(userSkills, jobSkills);
      
      expect(result.score).toBeGreaterThan(40);
      expect(result.score).toBeLessThan(80);
      expect(result.matched).toContain('JavaScript');
      expect(result.matched).toContain('React');
      expect(result.missing).toContain('TypeScript');
      expect(result.missing).toContain('Node.js');
    });

    it('should handle empty skill arrays', () => {
      const result1 = calculateMatch([], ['JavaScript']);
      expect(result1.score).toBe(0);
      
      const result2 = calculateMatch(['JavaScript'], []);
      expect(result2.score).toBe(0);
    });

    it('should provide match explanation', () => {
      const userSkills = ['JavaScript', 'React'];
      const jobSkills = ['JavaScript', 'React', 'TypeScript'];
      
      const result = calculateMatch(userSkills, jobSkills);
      
      expect(result.explanation).toBeDefined();
      expect(typeof result.explanation).toBe('string');
    });
  });

  describe('Semantic Ranking Quality', () => {
    it('should prioritize exact matches over partial matches', () => {
      const userSkills = ['JavaScript', 'React', 'TypeScript'];
      const job1Skills = ['JavaScript', 'React', 'TypeScript'];
      const job2Skills = ['JavaScript', 'React'];
      
      const result1 = calculateMatch(userSkills, job1Skills);
      const result2 = calculateMatch(userSkills, job2Skills);
      
      expect(result1.score).toBeGreaterThan(result2.score);
    });

    it('should weight relevant skills higher', () => {
      const userSkills = ['JavaScript', 'React', 'TypeScript', 'Node.js'];
      const job1Skills = ['JavaScript', 'React', 'TypeScript']; // Frontend focused
      const job2Skills = ['JavaScript', 'Python', 'Django']; // Different stack
      
      const result1 = calculateMatch(userSkills, job1Skills);
      const result2 = calculateMatch(userSkills, job2Skills);
      
      expect(result1.score).toBeGreaterThan(result2.score);
    });
  });
});
