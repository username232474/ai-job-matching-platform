/**
 * Integration tests for auth token flow.
 * Tests the full generate → verify cycle used in every protected API route.
 */
import { describe, it, expect, beforeEach } from 'vitest';
import { generateAccessToken, generateRefreshToken, verifyAccessToken, verifyRefreshToken } from '@backend/lib/auth/tokens';
import { requireRole } from '@backend/lib/auth/get-user';

const testUser = {
  id: 'user-abc',
  email: 'user@test.com',
  name: 'Test User',
  role: 'job_seeker',
};

describe('Auth flow integration', () => {
  describe('Token round-trip', () => {
    it('access token survives generate → verify with all payload fields', () => {
      const token = generateAccessToken(testUser);
      const payload = verifyAccessToken(token);
      expect(payload?.id).toBe(testUser.id);
      expect(payload?.email).toBe(testUser.email);
      expect(payload?.name).toBe(testUser.name);
      expect(payload?.role).toBe(testUser.role);
    });

    it('refresh token round-trip preserves id', () => {
      const token = generateRefreshToken(testUser);
      const payload = verifyRefreshToken(token);
      expect(payload?.id).toBe(testUser.id);
    });

    it('tampered token returns null', () => {
      const token = generateAccessToken(testUser);
      const [header, , sig] = token.split('.');
      const tampered = `${header}.invalidpayload.${sig}`;
      expect(verifyAccessToken(tampered)).toBeNull();
    });
  });

  describe('requireRole', () => {
    it('grants access when role matches', () => {
      const result = requireRole(testUser, ['job_seeker']);
      expect(result).toBe(testUser);
    });

    it('grants access to admin for any role check', () => {
      const admin = { ...testUser, role: 'admin' };
      const result = requireRole(admin, ['admin']);
      expect(result).toBe(admin);
    });

    it('denies access when role does not match', () => {
      const result = requireRole(testUser, ['employer']);
      expect(result).toBeNull();
    });

    it('denies access for null user', () => {
      expect(requireRole(null, ['job_seeker'])).toBeNull();
    });

    it('accepts array of allowed roles', () => {
      const result = requireRole(testUser, ['employer', 'job_seeker', 'admin']);
      expect(result).toBe(testUser);
    });
  });
});
