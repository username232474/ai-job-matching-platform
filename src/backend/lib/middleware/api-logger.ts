/**
 * API Request Logger Middleware
 * 
 * Captures API request metadata for performance monitoring and analytics.
 * Logs method, path, status code, duration, user ID, and IP address.
 * 
 * Usage in API routes:
 * 
 * ```typescript
 * import { withApiLogger } from '@backend/lib/middleware/api-logger';
 * 
 * export const GET = withApiLogger(async (req: NextRequest) => {
 *   // Your handler logic
 *   return NextResponse.json({ data: 'response' });
 * });
 * ```
 * 
 * Provides:
 * - Real latency metrics (p50, p95, p99)
 * - Requests per minute
 * - Error rate tracking
 * - Per-endpoint performance analysis
 */

import { NextRequest, NextResponse } from 'next/server';
import { sql } from '@backend/lib/db';
import { getCurrentUser } from '@backend/lib/auth/get-user';
import { logger } from '@backend/lib/logger';

type RouteHandler = (
  req: NextRequest,
  context?: { params: Record<string, string> }
) => Promise<NextResponse> | NextResponse;

interface ApiLogEntry {
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  userId: string | null;
  ipAddress: string | null;
}

/**
 * Extracts the client IP address from the request headers.
 * Checks X-Forwarded-For (proxy), X-Real-IP (nginx), then falls back to socket.
 */
function getClientIP(req: NextRequest): string | null {
  // Check X-Forwarded-For header (proxy/load balancer)
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) {
    // X-Forwarded-For can contain multiple IPs: "client, proxy1, proxy2"
    const ips = forwarded.split(',').map((ip) => ip.trim());
    return ips[0] || null;
  }

  // Check X-Real-IP header (nginx)
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp;

  // Fallback to connection remote address (may be proxy in production)
  // Note: Next.js doesn't expose socket directly, so this may be null
  return null;
}

/**
 * Cleans the request path by removing query strings and normalizing dynamic segments.
 * Example: /api/jobs/123?page=1 -> /api/jobs/[id]
 */
function normalizePath(url: string): string {
  try {
    const urlObj = new URL(url);
    let path = urlObj.pathname;

    // Remove query string
    // Optionally normalize dynamic route segments [id] for grouping
    // For now, keep the actual path for detailed per-endpoint metrics
    return path;
  } catch {
    return url;
  }
}

/**
 * Asynchronously logs API request data to the database.
 * Uses fire-and-forget pattern to avoid blocking the response.
 * Errors are logged but don't affect the API response.
 */
async function logRequestToDatabase(entry: ApiLogEntry): Promise<void> {
  try {
    await sql`
      INSERT INTO api_request_logs (method, path, status_code, duration_ms, user_id, ip_address, timestamp)
      VALUES (
        ${entry.method},
        ${entry.path},
        ${entry.statusCode},
        ${entry.durationMs},
        ${entry.userId},
        ${entry.ipAddress},
        NOW()
      )
    `;
  } catch (error) {
    // Log error but don't throw - logging failures shouldn't break API responses
    logger.error({
      type: 'api_logger_error',
      error: error instanceof Error ? error.message : String(error),
      entry,
    });
  }
}

/**
 * Higher-order function that wraps an API route handler with logging middleware.
 * 
 * Captures:
 * - Request start time
 * - User ID (if authenticated)
 * - Client IP address
 * - Response status code
 * - Request duration in milliseconds
 * 
 * Logs are written asynchronously to avoid blocking the response.
 */
export function withApiLogger(handler: RouteHandler): RouteHandler {
  return async (req: NextRequest, context?: { params: Record<string, string> }) => {
    const startTime = Date.now();

    // Get user ID (non-blocking - if it fails, we just don't log the user)
    let userId: string | null = null;
    try {
      const user = await getCurrentUser();
      userId = user?.id || null;
    } catch {
      // User lookup failed - continue without user ID
    }

    // Get client IP
    const ipAddress = getClientIP(req);

    // Execute the actual handler
    let response: NextResponse;
    try {
      response = await handler(req, context);
    } catch (error) {
      // Handler threw an error - log as 500 and re-throw
      const durationMs = Date.now() - startTime;
      const path = normalizePath(req.url);

      // Fire-and-forget log (don't await)
      logRequestToDatabase({
        method: req.method,
        path,
        statusCode: 500,
        durationMs,
        userId,
        ipAddress,
      }).catch(() => {
        // Ignore logging errors
      });

      throw error;
    }

    // Calculate duration
    const durationMs = Date.now() - startTime;
    const path = normalizePath(req.url);
    const statusCode = response.status;

    // Log to database asynchronously (fire-and-forget)
    logRequestToDatabase({
      method: req.method,
      path,
      statusCode,
      durationMs,
      userId,
      ipAddress,
    }).catch(() => {
      // Ignore logging errors
    });

    // Log slow requests (>1 second) to console for immediate visibility
    if (durationMs > 1000) {
      logger.warn({
        type: 'slow_request',
        method: req.method,
        path,
        durationMs,
        userId,
        statusCode,
      });
    }

    return response;
  };
}

/**
 * Query utilities for retrieving API metrics from the logs.
 * Used by the admin dashboard to compute real-time performance metrics.
 */

interface LatencyMetrics {
  p50: number;
  p95: number;
  p99: number;
}

interface ApiMetrics {
  latency: LatencyMetrics;
  requestsPerMinute: number;
  errorRate: number;
}

/**
 * Computes API performance metrics from recent request logs.
 * 
 * @param timeWindowMinutes - Time window to analyze (default: 5 minutes)
 * @returns API metrics including latency percentiles, request rate, and error rate
 */
export async function getApiMetrics(timeWindowMinutes: number = 5): Promise<ApiMetrics> {
  try {
    const since = new Date(Date.now() - timeWindowMinutes * 60 * 1000);

    // Get latency percentiles using PostgreSQL percentile_cont
    const latencyRows = await sql`
      SELECT
        PERCENTILE_CONT(0.50) WITHIN GROUP (ORDER BY duration_ms) as p50,
        PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY duration_ms) as p95,
        PERCENTILE_CONT(0.99) WITHIN GROUP (ORDER BY duration_ms) as p99
      FROM api_request_logs
      WHERE timestamp >= ${since.toISOString()}
    `;

    const latency: LatencyMetrics = {
      p50: Math.round(Number(latencyRows[0]?.p50) || 0),
      p95: Math.round(Number(latencyRows[0]?.p95) || 0),
      p99: Math.round(Number(latencyRows[0]?.p99) || 0),
    };

    // Get request count and error count
    const statsRows = await sql`
      SELECT
        COUNT(*) as total_requests,
        COUNT(*) FILTER (WHERE status_code >= 500) as error_count
      FROM api_request_logs
      WHERE timestamp >= ${since.toISOString()}
    `;

    const totalRequests = Number(statsRows[0]?.total_requests) || 0;
    const errorCount = Number(statsRows[0]?.error_count) || 0;

    // Calculate requests per minute
    const requestsPerMinute = Math.round(totalRequests / timeWindowMinutes);

    // Calculate error rate
    const errorRate = totalRequests > 0 ? errorCount / totalRequests : 0;

    return {
      latency,
      requestsPerMinute,
      errorRate,
    };
  } catch (error) {
    logger.error({
      type: 'get_api_metrics_error',
      error: error instanceof Error ? error.message : String(error),
    });

    // Return zero metrics on error
    return {
      latency: { p50: 0, p95: 0, p99: 0 },
      requestsPerMinute: 0,
      errorRate: 0,
    };
  }
}

/**
 * Gets per-endpoint performance metrics.
 * Useful for identifying slow endpoints.
 * 
 * @param limit - Maximum number of endpoints to return (default: 10)
 * @param timeWindowMinutes - Time window to analyze (default: 60 minutes)
 * @returns Array of endpoints with their average duration and request count
 */
export async function getEndpointMetrics(
  limit: number = 10,
  timeWindowMinutes: number = 60
): Promise<Array<{ path: string; avgDurationMs: number; requestCount: number }>> {
  try {
    const since = new Date(Date.now() - timeWindowMinutes * 60 * 1000);

    const rows = await sql`
      SELECT
        path,
        AVG(duration_ms)::integer as avg_duration_ms,
        COUNT(*) as request_count
      FROM api_request_logs
      WHERE timestamp >= ${since.toISOString()}
      GROUP BY path
      ORDER BY avg_duration_ms DESC
      LIMIT ${limit}
    `;

    return rows.map((row) => ({
      path: String(row.path),
      avgDurationMs: Number(row.avg_duration_ms),
      requestCount: Number(row.request_count),
    }));
  } catch (error) {
    logger.error({
      type: 'get_endpoint_metrics_error',
      error: error instanceof Error ? error.message : String(error),
    });
    return [];
  }
}
