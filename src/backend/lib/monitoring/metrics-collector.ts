/**
 * Metrics Collector Service
 * 
 * Centralized service for collecting system-wide performance and health metrics.
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3**
 * 
 * Provides:
 * - API metrics (latency percentiles, request rate, error rate) from api_request_logs table
 * - Database metrics (connection pool utilization, active queries)
 * - Composed metrics interface for admin dashboard
 * 
 * Usage:
 * ```typescript
 * import { metricsCollector } from '@backend/lib/monitoring/metrics-collector';
 * 
 * const metrics = await metricsCollector.getApiMetrics();
 * const dbMetrics = await metricsCollector.getDatabaseMetrics();
 * const allMetrics = await metricsCollector.getAllMetrics();
 * ```
 */

import { sql } from '@backend/lib/db/client';
import { getApiMetrics as getApiLoggerMetrics } from '@backend/lib/middleware/api-logger';
import { logger } from '@backend/lib/logger';

/**
 * Latency percentiles in milliseconds
 */
export interface LatencyMetrics {
  p50: number; // Median latency
  p95: number; // 95th percentile
  p99: number; // 99th percentile
}

/**
 * API performance metrics computed from recent request logs
 */
export interface ApiMetrics {
  latency: LatencyMetrics;
  requestsPerMinute: number;
  errorRate: number; // 0.0 to 1.0 (e.g., 0.02 = 2%)
}

/**
 * Database health and performance metrics
 */
export interface DatabaseMetrics {
  connectionPool: number; // Number of active connections in pool
  activeQueries: number; // Number of currently executing queries
  slowQueriesLastHour: number; // Queries taking >1 second
}

/**
 * Complete system metrics for admin dashboard
 */
export interface SystemMetrics {
  api: ApiMetrics;
  database: DatabaseMetrics;
}

/**
 * Metrics Collector Class
 * 
 * Provides methods to query performance metrics from various system components.
 */
export class MetricsCollector {
  /**
   * Gets API performance metrics from the api_request_logs table.
   * Composes the existing getApiMetrics from api-logger middleware.
   * 
   * @param timeWindowMinutes - Time window to analyze (default: 5 minutes)
   * @returns API metrics including latency percentiles, request rate, and error rate
   */
  async getApiMetrics(timeWindowMinutes: number = 5): Promise<ApiMetrics> {
    try {
      // Use the existing implementation from api-logger
      return await getApiLoggerMetrics(timeWindowMinutes);
    } catch (error) {
      logger.error({
        type: 'metrics_collector_api_error',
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
   * Gets database performance metrics.
   * 
   * Queries:
   * - Connection pool size from pg_stat_activity
   * - Active query count from pg_stat_activity
   * - Slow query count (>1s) from api_request_logs or pg_stat_statements if available
   * 
   * @returns Database metrics including connection pool, active queries, and slow query count
   */
  async getDatabaseMetrics(): Promise<DatabaseMetrics> {
    try {
      // Query PostgreSQL system tables for connection pool info
      const connectionPoolRows = await sql`
        SELECT COUNT(*) as active_connections
        FROM pg_stat_activity
        WHERE datname = current_database()
          AND state = 'active'
      `;

      const connectionPool = Number(connectionPoolRows[0]?.active_connections) || 0;

      // Count currently active queries (excluding idle connections)
      const activeQueriesRows = await sql`
        SELECT COUNT(*) as active_queries
        FROM pg_stat_activity
        WHERE datname = current_database()
          AND state = 'active'
          AND query NOT ILIKE '%pg_stat_activity%'
      `;

      const activeQueries = Number(activeQueriesRows[0]?.active_queries) || 0;

      // Count slow queries in the last hour from api_request_logs
      // A "slow query" is defined as an API request taking >1000ms
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      const slowQueriesRows = await sql`
        SELECT COUNT(*) as slow_queries
        FROM api_request_logs
        WHERE timestamp >= ${oneHourAgo.toISOString()}
          AND duration_ms > 1000
      `;

      const slowQueriesLastHour = Number(slowQueriesRows[0]?.slow_queries) || 0;

      return {
        connectionPool,
        activeQueries,
        slowQueriesLastHour,
      };
    } catch (error) {
      logger.error({
        type: 'metrics_collector_database_error',
        error: error instanceof Error ? error.message : String(error),
      });

      // Return zero metrics on error
      return {
        connectionPool: 0,
        activeQueries: 0,
        slowQueriesLastHour: 0,
      };
    }
  }

  /**
   * Gets all system metrics at once.
   * Useful for admin dashboard that needs complete metrics in a single call.
   * 
   * @returns Complete system metrics including API and database metrics
   */
  async getAllMetrics(): Promise<SystemMetrics> {
    const [api, database] = await Promise.all([
      this.getApiMetrics(),
      this.getDatabaseMetrics(),
    ]);

    return {
      api,
      database,
    };
  }
}

/**
 * Singleton instance of MetricsCollector for use throughout the application.
 */
export const metricsCollector = new MetricsCollector();
