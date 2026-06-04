import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, rateLimiters } from './rate-limit';
import { validateFileUpload, validateSQLInput } from './security';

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
  const {
    requireAuth = false,
    rateLimitType = 'api',
    validateInput = true,
    allowedRoles = [],
  } = options;

  // Get client identifier for rate limiting
  const identifier = request.headers.get('x-forwarded-for') || 
                    request.headers.get('x-real-ip') || 
                    'anonymous';

  // Check rate limit
  const rateLimitResult = await checkRateLimit(identifier, rateLimiters[rateLimitType]);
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
          }
        }
      ),
    };
  }

  // Check authentication if required
  if (requireAuth) {
    const token = request.headers.get('authorization')?.replace('Bearer ', '');
    if (!token) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: 'Authentication required' },
          { status: 401 }
        ),
      };
    }

    // Verify JWT token (simplified - in production use proper verification)
    try {
      const jwt = require('jsonwebtoken');
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      
      // Check role if specified
      if (allowedRoles.length > 0 && !allowedRoles.includes(decoded.role)) {
        return {
          authorized: false,
          response: NextResponse.json(
            { error: 'Insufficient permissions' },
            { status: 403 }
          ),
        };
      }

      return { authorized: true, userId: decoded.id };
    } catch (error) {
      return {
        authorized: false,
        response: NextResponse.json(
          { error: 'Invalid or expired token' },
          { status: 401 }
        ),
      };
    }
  }

  return { authorized: true };
}

// Middleware wrapper for API routes
export function withAPIProtection(options: APIProtectionOptions = {}) {
  return async (request: NextRequest, context: any) => {
    const protection = await protectAPI(request, options);
    
    if (!protection.authorized) {
      return protection.response;
    }

    // Add user ID to context if authenticated
    if (protection.userId) {
      context.userId = protection.userId;
    }

    return null; // Continue to handler
  };
}

// Input validation middleware
export function validateRequestBody(schema: any) {
  return async (request: NextRequest) => {
    try {
      const body = await request.json();
      
      // Validate against schema (using Zod in production)
      if (validateSQLInput(JSON.stringify(body))) {
        return { valid: true, data: body };
      }
      
      return { valid: false, error: 'Invalid input detected' };
    } catch (error) {
      return { valid: false, error: 'Invalid request body' };
    }
  };
}
