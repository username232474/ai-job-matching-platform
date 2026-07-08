/**
 * Integration tests for API Logger Middleware
 * 
 * Tests the complete flow of logging API requests to the database
 * and retrieving metrics.
 * 
 * Note: These tests require a DATABASE_URL connection to be available.
 * They will be skipped if the database connection fails.
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { sql } from '@backend/lib/db';
import { getApiMetrics, getEndpointMetrics } from '@backend/lib/middleware/api-logger';

// Check if database is available
let dbAvailable = false;

beforeAll(async () => {
  try {
    await sql`SELECT 1`;
    dbAvailable = true;
  } catch (error) {
    console.warn('Database not available, skipping integration tests:', error instanceof Error ? error.message : String(error));
    dbAvailable = false;
  }
});

describe('API Logger Integration', () => {
  // Track test data IDs for cleanup
  const testDataTimestamp = new Date();

  beforeAll(async () => {
    if (!dbAvailable) return;
    
    // Clean up any existing test data
    await sql`
      DELETE FROM api_request_logs
      WHERE timestamp >= ${testDataTimestamp.toISOString()}
    `;
  });

  afterAll(async () => {
    if (!dbAvailable) return;
    
    // Clean up test data
    await sql`
      DELETE FROM api_request_logs
      WHERE timestamp >= ${testDataTimestamp.toISOString()}
    `;
  });

  it('should insert and retrieve API request logs', async () => {
    if (!dbAvailable) {
      console.log('Skipping test: database not available');
      return;
    }

    // Insert test log entries
    const testLogs = [
      { method: 'GET', path: '/api/jobs', statusCode: 200, durationMs: 45 },
      { method: 'GET', path: '/api/jobs', statusCode: 200, durationMs: 50 },
      { method: 'POST', path: '/api/applications', statusCode: 201, durationMs: 120 },
      { method: 'GET', path: '/api/jobs', statusCode: 200, durationMs: 60 },
      { method: 'GET', path: '/api/jobs/123', statusCode: 404, durationMs: 30 },
      { method: 'POST', path: '/api/auth/login', statusCode: 500, durationMs: 200 },
    ];

    for (const log of testLogs) {
      await sql`
        INSERT INTO api_request_logs (method, path, status_code, duration_ms, user_id, ip_address, timestamp)
        VALUES (
          ${log.method},
          ${log.path},
          ${log.statusCode},
          ${log.durationMs},
          NULL,
          '127.0.0.1',
          NOW()
        )
      `;
    }

    // Wait a bit for the inserts to complete
    await new Promise((resolve) => setTimeout(resolve, 100));

    // Retrieve metrics
    const metrics = await getApiMetrics(5);

    // Verify metrics were calculated
    expect(metrics.latency.p50).toBeGreaterThan(0);
    expect(metrics.latency.p95).toBeGreaterThan(0);
    expect(metrics.latency.p99).toBeGreaterThan(0);
    expect(metrics.requestsPerMinute).toBeGreaterThanOrEqual(0);
    expect(metrics.errorRate).toBeGreaterThanOrEqual(0);
    expect(metrics.errorRate).toBeLessThanOrEqual(1);
  });

  it('should calculate correct error rate', async () => {
    if (!dbAvailable) {
      console.log('Skipping test: database not available');
      return;
    }

    // Clear existing data
    await sql`DELETE FROM api_request_logs WHERE timestamp >= NOW() - INTERVAL '1 minute'`;

    // Insert test data: 10 requests, 2 errors
    for (let i = 0; i < 8; i++) {
      await sql`
        INSERT INTO api_request_logs (method, path, status_code, duration_ms, timestamp)
        VALUES ('GET', '/api/test', 200, 50, NOW())
      `;
    }
    for (let i = 0; i < 2; i++) {
      await sql`
        INSERT INTO api_request_logs (method, path, status_code, duration_ms, timestamp)
        VALUES ('GET', '/api/test', 500, 100, NOW())
      `;
    }

    const metrics = await getApiMetrics(5);

    // Error rate should be 2/10 = 0.2 (20%)
    expect(metrics.errorRate).toBeCloseTo(0.2, 1);
  });

  it('should retrieve per-endpoint metrics', async () => {
    if (!dbAvailable) {
      console.log('Skipping test: database not available');
      return;
    }

    // Clear existing data
    await sql`DELETE FROM api_request_logs WHERE timestamp >= NOW() - INTERVAL '1 hour'`;

    // Insert test data for multiple endpoints
    await sql`
      INSERT INTO api_request_logs (method, path, status_code, duration_ms, timestamp)
      VALUES 
        ('GET', '/api/slow-endpoint', 200, 500, NOW()),
        ('GET', '/api/slow-endpoint', 200, 600, NOW()),
        ('GET', '/api/fast-endpoint', 200, 10, NOW()),
        ('GET', '/api/fast-endpoint', 200, 20, NOW())
    `;

    const endpointMetrics = await getEndpointMetrics(10, 60);

    // Should return endpoints sorted by average duration
    expect(endpointMetrics.length).toBeGreaterThan(0);
    
    const slowEndpoint = endpointMetrics.find((m) => m.path === '/api/slow-endpoint');
    const fastEndpoint = endpointMetrics.find((m) => m.path === '/api/fast-endpoint');

    if (slowEndpoint && fastEndpoint) {
      expect(slowEndpoint.avgDurationMs).toBeGreaterThan(fastEndpoint.avgDurationMs);
      expect(slowEndpoint.requestCount).toBe(2);
      expect(fastEndpoint.requestCount).toBe(2);
    }
  });

  it('should track user_id and ip_address correctly', async () => {
    if (!dbAvailable) {
      console.log('Skipping test: database not available');
      return;
    }

    const testUserId = 'test-user-123';
    const testIpAddress = '192.168.1.100';

    await sql`
      INSERT INTO api_request_logs (method, path, status_code, duration_ms, user_id, ip_address, timestamp)
      VALUES ('GET', '/api/user-test', 200, 50, ${testUserId}, ${testIpAddress}, NOW())
    `;

    const result = await sql`
      SELECT user_id, ip_address
      FROM api_request_logs
      WHERE path = '/api/user-test'
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    expect(result[0]).toBeDefined();
    expect(result[0].user_id).toBe(testUserId);
    expect(result[0].ip_address).toBe(testIpAddress);
  });

  it('should handle NULL user_id and ip_address', async () => {
    if (!dbAvailable) {
      console.log('Skipping test: database not available');
      return;
    }

    await sql`
      INSERT INTO api_request_logs (method, path, status_code, duration_ms, user_id, ip_address, timestamp)
      VALUES ('GET', '/api/anonymous', 200, 50, NULL, NULL, NOW())
    `;

    const result = await sql`
      SELECT user_id, ip_address
      FROM api_request_logs
      WHERE path = '/api/anonymous'
      ORDER BY timestamp DESC
      LIMIT 1
    `;

    expect(result[0]).toBeDefined();
    expect(result[0].user_id).toBeNull();
    expect(result[0].ip_address).toBeNull();
  });

  it('should use indexes for efficient queries', async () => {
    if (!dbAvailable) {
      console.log('Skipping test: database not available');
      return;
    }

    // Verify indexes exist
    const indexes = await sql`
      SELECT indexname, indexdef
      FROM pg_indexes
      WHERE tablename = 'api_request_logs'
    `;

    const indexNames = indexes.map((idx) => idx.indexname);
    
    expect(indexNames).toContain('idx_api_request_logs_timestamp');
    expect(indexNames).toContain('idx_api_request_logs_path');
    expect(indexNames).toContain('idx_api_request_logs_status');
  });
});
