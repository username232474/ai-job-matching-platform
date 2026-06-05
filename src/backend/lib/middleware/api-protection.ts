import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimiters } from './rate-limit';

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

    // CSRF is enforced at the middleware (middleware.ts) layer for all routes.
    // No need to re-validate here — doing so causes false 403s on same-origin
    // requests that don't carry an x-csrf-token header.

    return handler(req, context);
  };
}
