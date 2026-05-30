import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { POST } from '@/app/api/jobs/route';

// Mock dependencies
vi.mock('@neondatabase/serverless', () => ({
  neon: vi.fn(() => vi.fn()),
}));

describe('Jobs API', () => {
  describe('POST /api/jobs', () => {
    it('should require authentication', async () => {
      const request = new Request('http://localhost:3000/api/jobs', {
        method: 'POST',
        body: JSON.stringify({ title: 'Test Job' }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(401);
      expect(data.error).toContain('Unauthorized');
    });

    it('should require employer role', async () => {
      // Mock authenticated user with candidate role
      const request = new Request('http://localhost:3000/api/jobs', {
        method: 'POST',
        headers: {
          'Cookie': 'auth_token=mock_token',
        },
        body: JSON.stringify({ title: 'Test Job' }),
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(403);
      expect(data.error).toContain('Employers only');
    });

    it('should validate required fields', async () => {
      const request = new Request('http://localhost:3000/api/jobs', {
        method: 'POST',
        body: JSON.stringify({}), // Missing required fields
      });

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(400);
    });
  });

  describe('GET /api/jobs', () => {
    it('should return jobs list', async () => {
      const request = new Request('http://localhost:3000/api/jobs');

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.jobs).toBeDefined();
      expect(Array.isArray(data.jobs)).toBe(true);
    });

    it('should return single job by ID', async () => {
      const request = new Request('http://localhost:3000/api/jobs?id=1');

      const response = await POST(request);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.job).toBeDefined();
    });
  });
});
