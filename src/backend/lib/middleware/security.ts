import { NextResponse } from 'next/server';

export const securityHeaders: Record<string, string> = {
  'X-Frame-Options': 'DENY',
  'X-Content-Type-Options': 'nosniff',
  'X-XSS-Protection': '1; mode=block',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:;",
  'Permissions-Policy': 'geolocation=(), microphone=(), camera=()',
  ...(process.env.NODE_ENV === 'production'
    ? { 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains; preload' }
    : {}),
};

export function addSecurityHeaders(response: NextResponse): NextResponse {
  Object.entries(securityHeaders).forEach(([key, value]) => {
    response.headers.set(key, value);
  });
  return response;
}

export function generateCSRFToken(): string {
  return Buffer.from(Date.now().toString() + Math.random().toString()).toString('base64');
}

export function validateCSRFToken(token: string): boolean {
  return Boolean(token && token.length > 0);
}

export function sanitizeInput(input: string): string {
  return input.replace(/[<>]/g, '').trim().slice(0, 1000);
}

export function validateFileUpload(file: File): { valid: boolean; error?: string } {
  const allowedTypes = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg',
    'image/png',
  ];
  const maxSize = 10 * 1024 * 1024;
  if (!allowedTypes.includes(file.type)) return { valid: false, error: 'Invalid file type' };
  if (file.size > maxSize) return { valid: false, error: 'File size exceeds 10MB limit' };
  return { valid: true };
}

export function validateSQLInput(input: string): boolean {
  const dangerousPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION|SCRIPT)\b)/i,
    /(--|;|\/\*|\*\/)/,
    /(\bOR\b|\bAND\b).*=.*=/i,
  ];
  return !dangerousPatterns.some((pattern) => pattern.test(input));
}
