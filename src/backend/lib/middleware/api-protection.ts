import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimiters } from './rate-limit';
import { generateCsrfToken, validateCsrfToken } from './csrf';

// ─── Legacy protectAPI (used by login, register, jobs routes) ────────────────

export interface APIProtectionOptions {
  requireAuth?: boolean;
  rateLimitType?: 'auth' | 'api' | 'search' | 'upload';
  validateInput?: boolean;
  allowedRoles?: string[];
}

export async function protectAPI(
  request: NextRequest,
  options: APIProtectionOptions = {}
): Promise<{ authorized: boolean; response?: NextResponse; userId?: string }> {
  const { rateLimitType = 'api' } = options;

  const identifier =
    request.headers.get('x-forwarded-for') ||
    request.headers.get('x-real-ip') ||
    'anonymous';

  const rateLimitResult = await checkRateLimit(
    identifier,
    rateLimiters[rateLimitType]
  );

  if (!rateLimitResult.success) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Limit': '100',
            'X-RateLimit-Remaining': rateLimitResult.remaining.toString(),
            'X-RateLimit-Reset': rateLimitResult.reset.toString(),
          },
        }
      ),
    };
  }

  return { authorized: true };
}

// ─── New withAPIProtection wrapper (used by newer routes) ────────────────────

export function withAPIProtection(handler: Function) {
  return async function (req: NextRequest, context: unknown) {
    const identifier =
      req.headers.get('x-forwarded-for') ||
      req.headers.get('x-real-ip') ||
      'anonymous';

    const limiter = await checkRateLimit(identifier, rateLimiters.api);
    if (!limiter.success) {
      return NextResponse.json({ error: 'Too many requests' }, { status: 429 });
    }

    // CSRF protection for mutating methods
    const method = req.method;
    if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
      const csrfToken = req.headers.get('x-csrf-token');
      const cookieToken = req.cookies.get('csrf-token')?.value;

      if (!validateCsrfToken(csrfToken ?? null, cookieToken ?? null)) {
        return NextResponse.json(
          { error: 'Invalid CSRF token' },
          { status: 403 }
        );
      }
    }

    const response = await handler(req, context);

    // Rotate CSRF token on GET responses
    if (method === 'GET') {
      const csrfToken = generateCsrfToken();
      response.cookies.set('csrf-token', csrfToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      });
      response.headers.set('x-csrf-token', csrfToken);
    }

    return response;
  };
}
