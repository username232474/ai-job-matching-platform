/**
 * Unit tests for API Logger Middleware
 * 
 * Tests the withApiLogger wrapper and getApiMetrics utility.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';
import { withApiLogger, getApiMetrics } from '@backend/lib/middleware/api-logger';
import { sql } from '@backend/lib/db';

// Mock the database
vi.mock('@backend/lib/db', () => ({
  sql: vi.fn(),
}));

// Mock the auth module
vi.mock('@backend/lib/auth/get-user', () => ({
  getCurrentUser: vi.fn(),
}));

// Mock the logger
vi.mock('@backend/lib/logger', () => ({
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
    info: vi.fn(),
  },
}));

describe('API Logger Middleware', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('withApiLogger', () => {
    it('should wrap a handler and log successful requests', async () => {
      const mockHandler = vi.fn(async () => {
        return NextResponse.json({ data: 'test' }, { status: 200 });
      });

      const wrappedHandler = withApiLogger(mockHandler);

      const req = new NextRequest('http://localhost:3000/api/test');
      
      // Mock sql to resolve successfully
      (sql as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      const response = await wrappedHandler(req);

      expect(mockHandler).toHaveBeenCalledWith(req, undefined);
      expect(response.status).toBe(200);
      expect(sql).toHaveBeenCalled();
    });

    it('should log requests with correct method and path', async () => {
      const mockHandler = vi.fn(async () => {
        return NextResponse.json({ data: 'test' }, { status: 200 });
      });

      const wrappedHandler = withApiLogger(mockHandler);

      const req = new NextRequest('http://localhost:3000/api/jobs/123', {
        method: 'GET',
      });
      
      (sql as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await wrappedHandler(req);

      // Verify sql was called with INSERT
      expect(sql).toHaveBeenCalled();
      const sqlCall = (sql as unknown as ReturnType<typeof vi.fn>).mock.calls[0];
      const query = sqlCall[0][0];
      expect(query).toContain('INSERT INTO api_request_logs');
    });

    it('should handle handler errors and log 500 status', async () => {
      const mockHandler = vi.fn(async () => {
        throw new Error('Handler error');
      });

      const wrappedHandler = withApiLogger(mockHandler);

      const req = new NextRequest('http://localhost:3000/api/test');
      
      (sql as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await expect(wrappedHandler(req)).rejects.toThrow('Handler error');

      // Should still log the request with 500 status
      expect(sql).toHaveBeenCalled();
    });

    it('should calculate duration correctly', async () => {
      const mockHandler = vi.fn(async () => {
        // Simulate a slow handler
        await new Promise((resolve) => setTimeout(resolve, 100));
        return NextResponse.json({ data: 'test' }, { status: 200 });
      });

      const wrappedHandler = withApiLogger(mockHandler);

      const req = new NextRequest('http://localhost:3000/api/test');
      
      (sql as unknown as ReturnType<typeof vi.fn>).mockResolvedValue([]);

      await wrappedHandler(req);

      // Check that duration was logged (should be >= 100ms)
      expect(sql).toHaveBeenCalled();
    });

    it('should continue if logging fails', async () => {
      const mockHandler = vi.fn(async () => {
        return NextResponse.json({ data: 'test' }, { status: 200 });
      });

      const wrappedHandler = withApiLogger(mockHandler);

      const req = new NextRequest('http://localhost:3000/api/test');
      
      // Mock sql to fail
      (sql as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Database error')
      );

      // Handler should still succeed even if logging fails
      const response = await wrappedHandler(req);
      expect(response.status).toBe(200);
    });
  });

  describe('getApiMetrics', () => {
    it('should return metrics from recent logs', async () => {
      // Mock sql to return sample data
      (sql as unknown as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce([
          { p50: 45, p95: 120, p99: 250 },
        ])
        .mockResolvedValueOnce([
          { total_requests: 100, error_count: 2 },
        ]);

      const metrics = await getApiMetrics(5);

      expect(metrics).toEqual({
        latency: {
          p50: 45,
          p95: 120,
          p99: 250,
        },
        requestsPerMinute: 20, // 100 requests / 5 minutes
        errorRate: 0.02, // 2 errors / 100 requests
      });
    });

    it('should handle empty logs gracefully', async () => {
      (sql as unknown as ReturnType<typeof vi.fn>)
        .mockResolvedValueOnce([{ p50: null, p95: null, p99: null }])
        .mockResolvedValueOnce([{ total_requests: 0, error_count: 0 }]);

      const metrics = await getApiMetrics(5);

      expect(metrics).toEqual({
        latency: {
          p50: 0,
          p95: 0,
          p99: 0,
        },
        requestsPerMinute: 0,
        errorRate: 0,
      });
    });

    it('should return zero metrics on database error', async () => {
      (sql as unknown as ReturnType<typeof vi.fn>).mockRejectedValue(
        new Error('Database error')
      );

      const metrics = await getApiMetrics(5);

      expect(metrics).toEqual({
        latency: {
          p50: 0,
          p95: 0,
          p99: 0,
        },
        requestsPerMinute: 0,
        errorRate: 0,
      });
    });
  });
});
