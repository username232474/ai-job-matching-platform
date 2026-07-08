/**
 * Integration Test: Embedding Failure Recovery
 *
 * Tests the embedding failure logging and recovery system:
 * - Worker logs failures to failed_embeddings table
 * - Admin can query failed embeddings with pagination
 * - Admin can retry failed embeddings
 *
 * Requires: running Next.js dev server at API_URL and a live DATABASE_URL.
 * References Requirements: 9.1, 9.2, 9.3, 9.4
 */

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { sql } from '@backend/lib/db/client';
import { randomUUID } from 'crypto';
import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET ?? 'test-secret-key-min-32-chars-long!!';
const API_URL = process.env.API_URL ?? 'http://localhost:3000';

async function isServerAvailable(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/admin/health`, { signal: AbortSignal.timeout(2000) });
    return res.status < 500;
  } catch {
    return false;
  }
}

describe('Embedding Failure Recovery', () => {
  let adminUserId: string;
  let adminToken: string;
  let testEntityId: string;
  let createdFailureIds: string[] = [];
  let serverAvailable = false;

  beforeAll(async () => {
    serverAvailable = await isServerAvailable();
    if (!serverAvailable) return;

    adminUserId = randomUUID();
    const adminEmail = `admin-embed-test-${Date.now()}@example.com`;

    await sql`
      INSERT INTO users (id, email, name, role, password, "emailVerified")
      VALUES (${adminUserId}, ${adminEmail}, 'Admin Test User', 'admin', 'hash', true)
    `;

    adminToken = jwt.sign({ id: adminUserId, role: 'admin' }, SECRET, { expiresIn: '1h' });

    testEntityId = randomUUID().replace(/-/g, '').slice(0, 24);
    const failureId1 = randomUUID().replace(/-/g, '').slice(0, 24);
    const failureId2 = randomUUID().replace(/-/g, '').slice(0, 24);
    createdFailureIds.push(failureId1, failureId2);

    await sql`
      INSERT INTO failed_embeddings (id, entity_type, entity_id, error_message, retry_count, created_at)
      VALUES
        (${failureId1}, 'profile', ${testEntityId}, 'Test error message', 1, NOW()),
        (${failureId2}, 'job', 'job_test_123', 'Another test error', 2, NOW())
    `;
  });

  afterAll(async () => {
    if (!serverAvailable) return;
    await sql`DELETE FROM failed_embeddings WHERE id = ANY(${createdFailureIds})`.catch(() => {});
    await sql`DELETE FROM users WHERE id = ${adminUserId}`.catch(() => {});
  });

  describe('GET /api/admin/embeddings/failed', () => {
    it('should require admin role', async () => {
      if (!serverAvailable) return;
      const response = await fetch(`${API_URL}/api/admin/embeddings/failed`, {
        headers: { Cookie: `auth_token=invalid` },
      });
      expect(response.status).toBe(403);
      const data = await response.json();
      expect(data.error).toBe('Admin access required');
    });

    it('should return paginated failed embeddings', async () => {
      if (!serverAvailable) return;
      const response = await fetch(`${API_URL}/api/admin/embeddings/failed?page=1&limit=10`, {
        headers: { Cookie: `auth_token=${adminToken}` },
      });
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data).toHaveProperty('failedEmbeddings');
      expect(data).toHaveProperty('total');
      expect(data).toHaveProperty('page', 1);
      expect(data).toHaveProperty('limit', 10);
      expect(Array.isArray(data.failedEmbeddings)).toBe(true);
      expect(data.total).toBeGreaterThanOrEqual(2);
      if (data.failedEmbeddings.length > 0) {
        const record = data.failedEmbeddings[0];
        expect(record).toHaveProperty('id');
        expect(record).toHaveProperty('entityType');
        expect(record).toHaveProperty('entityId');
        expect(record).toHaveProperty('errorMessage');
        expect(record).toHaveProperty('retryCount');
        expect(record).toHaveProperty('createdAt');
      }
    });

    it('should handle custom pagination parameters', async () => {
      if (!serverAvailable) return;
      const response = await fetch(`${API_URL}/api/admin/embeddings/failed?page=1&limit=1`, {
        headers: { Cookie: `auth_token=${adminToken}` },
      });
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.page).toBe(1);
      expect(data.limit).toBe(1);
      expect(data.failedEmbeddings.length).toBeLessThanOrEqual(1);
    });
  });

  describe('POST /api/admin/embeddings/retry', () => {
    it('should require admin role', async () => {
      if (!serverAvailable) return;
      const response = await fetch(`${API_URL}/api/admin/embeddings/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: `auth_token=invalid` },
        body: JSON.stringify({ entityId: testEntityId, entityType: 'profile' }),
      });
      expect(response.status).toBe(403);
      const data = await response.json();
      expect(data.error).toBe('Admin access required');
    });

    it('should validate request body', async () => {
      if (!serverAvailable) return;
      const response = await fetch(`${API_URL}/api/admin/embeddings/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: `auth_token=${adminToken}` },
        body: JSON.stringify({ entityId: '', entityType: 'invalid' }),
      });
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toBeTruthy();
    });

    it('should return 404 if no failed embedding record exists', async () => {
      if (!serverAvailable) return;
      const nonExistentId = randomUUID();
      const response = await fetch(`${API_URL}/api/admin/embeddings/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: `auth_token=${adminToken}` },
        body: JSON.stringify({ entityId: nonExistentId, entityType: 'profile' }),
      });
      expect(response.status).toBe(404);
      const data = await response.json();
      expect(data.error).toContain('No failed embedding record found');
    });

    it('should retry a failed embedding and remove from failed_embeddings', async () => {
      if (!serverAvailable) return;
      const before = await sql`
        SELECT * FROM failed_embeddings
        WHERE entity_type = 'profile' AND entity_id = ${testEntityId}
      `;
      expect(before.length).toBe(1);

      const response = await fetch(`${API_URL}/api/admin/embeddings/retry`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Cookie: `auth_token=${adminToken}` },
        body: JSON.stringify({ entityId: testEntityId, entityType: 'profile' }),
      });
      expect(response.status).toBe(200);
      const data = await response.json();
      expect(data.success).toBe(true);
      expect(data.entityId).toBe(testEntityId);
      expect(data.entityType).toBe('profile');

      const after = await sql`
        SELECT * FROM failed_embeddings
        WHERE entity_type = 'profile' AND entity_id = ${testEntityId}
      `;
      expect(after.length).toBe(0);
    });
  });
});
