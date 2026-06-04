import crypto from 'crypto';

const CSRF_SECRET = process.env.CSRF_SECRET || 'default-secret-change-me';

export function generateCsrfToken(): string {
  return crypto
    .createHmac('sha256', CSRF_SECRET)
    .update(Date.now().toString())
    .digest('hex');
}

export function validateCsrfToken(token: string | null, cookieToken: string | null): boolean {
  if (!token || !cookieToken) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(cookieToken));
}