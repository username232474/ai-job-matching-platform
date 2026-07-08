# Design Document: Platform Completion and Critical Fixes

## Overview

This design addresses 21 critical issues discovered during platform audit, organized into three waves:

**Wave 1 - Critical Fixes (Issues 1-10):** Broken functionality that prevents core features from working
**Wave 2 - Missing Features (Issues 11-20):** Incomplete implementations that impact performance, monitoring, and user experience
**Wave 3 - Test Coverage (Issue 21):** Zero test coverage preventing confident refactoring

The design follows a pragmatic approach: fix broken endpoints first, add missing database infrastructure second, implement comprehensive testing third. Each fix is scoped to minimize regression risk while maximizing user impact.

## Architecture

### System Components

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                    │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │  Settings    │  │   Resume     │  │    Admin     │     │
│  │    Page      │  │   Report     │  │  Dashboard   │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          v                  v                  v
┌─────────────────────────────────────────────────────────────┐
│                    API Routes (Next.js)                      │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Settings   │  │Recommendations│  │   Metrics    │     │
│  │     API      │  │     API       │  │     API      │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          v                  v                  v
┌─────────────────────────────────────────────────────────────┐
│                   Backend Services                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ Settings     │  │ Recommendation│  │  Metrics     │     │
│  │  Service     │  │    Engine     │  │  Collector   │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
└─────────┼──────────────────┼──────────────────┼────────────┘
          │                  │                  │
          v                  v                  v
┌─────────────────────────────────────────────────────────────┐
│                PostgreSQL + pgvector                         │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │User Settings │  │ Applications │  │   Metrics    │     │
│  │    Table     │  │(+ match_score)│  │     Log      │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘

                              ┌──────────────┐
                              │   Workers    │
                              │  (Bull MQ)   │
                              └──────┬───────┘
                                     │
                              ┌──────v───────┐
                              │   Worker     │
                              │   Monitor    │
                              └──────────────┘
```

### Data Flow

**Settings Persistence:**
1. User modifies settings in frontend
2. Frontend POSTs to `/api/user/settings/{type}`
3. API validates and stores to `user_settings` table
4. Returns success response

**Resume Report Enhancement:**
1. User visits resume report page
2. Frontend fetches `/api/recommendations/jobs?limit=3`
3. API queries recommendation engine
4. Returns top 3 job matches with scores

**Admin Metrics Collection:**
1. Admin dashboard requests `/api/admin/metrics`
2. API queries `api_request_logs` table for real metrics
3. Computes p50/p95/p99 latency, requests per minute, error rate
4. Returns calculated metrics

## Components and Interfaces

### 1. User Settings API

**New Routes:**

```typescript
// /app/api/user/settings/notifications/route.ts
export async function GET(req: NextRequest): Promise<NextResponse> {
  // Fetch user settings from database
  // Return: { emailNotifications: boolean, pushNotifications: boolean, jobAlertFrequency: string }
}

export async function PUT(req: NextRequest): Promise<NextResponse> {
  // Parse request body: { emailNotifications, pushNotifications, jobAlertFrequency }
  // Validate settings
  // Upsert to user_settings table
  // Return: { success: true }
}

// /app/api/user/settings/privacy/route.ts
export async function GET(req: NextRequest): Promise<NextResponse> {
  // Fetch privacy settings from database
  // Return: { anonymousMode: boolean, showProfileInSearch: boolean }
}

export async function PUT(req: NextRequest): Promise<NextResponse> {
  // Parse request body: { anonymousMode, showProfileInSearch }
  // Validate settings
  // Update job_seeker_profiles table (isAnonymous field)
  // Upsert additional privacy flags to user_settings table
  // Return: { success: true }
}
```

### 2. Job Recommendations API

**New Route:**

```typescript
// /app/api/recommendations/jobs/route.ts
export async function GET(req: NextRequest): Promise<NextResponse> {
  // Parse query params: limit (default 10)
  // Get current user from JWT
  // Call recommendationEngine.getRecommendationsForUser(userId, limit)
  // Map results to frontend format: { id, title, company, location, matchScore }
  // Return: { recommendations: JobRecommendation[] }
}

interface JobRecommendation {
  id: string;
  title: string;
  company: string;
  location: string;
  matchScore: number; // 0-100
}
```

### 3. Skill Gap Analysis Enhancement

**Modified Route:**

```typescript
// /app/api/matching/skill-gap/route.ts (EXISTING - MODIFY)
export async function GET(req: NextRequest): Promise<NextResponse> {
  // Parse jobId query param
  // If jobId === "market", analyze across all active jobs
  // Otherwise, analyze for specific job
  // Return: { missing: Array<{name: string, demand: number}> }
}
```

### 4. Admin Metrics Collection

**Modified Service:**

```typescript
// src/backend/lib/monitoring/metrics-collector.ts (NEW)
export class MetricsCollector {
  async getApiMetrics(): Promise<ApiMetrics> {
    // Query api_request_logs for last 5 minutes
    // Calculate p50, p95, p99 latency percentiles
    // Calculate requests per minute
    // Calculate error rate (5xx responses / total requests)
    // Return real metrics
  }
}

interface ApiMetrics {
  latency: { p50: number; p95: number; p99: number };
  requestsPerMinute: number;
  errorRate: number;
}
```

### 5. Worker Health Monitoring

**Modified Worker Initialization:**

```typescript
// src/backend/lib/workers/embedding-worker.ts (MODIFY)
import { workerMonitor } from '@backend/lib/monitoring/worker-health';

export function startEmbeddingWorker() {
  const workerId = `embedding-worker-${process.pid}`;
  workerMonitor.registerWorker(workerId, 'embeddings');
  
  // Existing worker code...
  worker.on('completed', (job) => {
    workerMonitor.recordJobProcessed(workerId, job.finishedOn - job.processedOn, true);
  });
  
  worker.on('failed', (job) => {
    workerMonitor.recordJobProcessed(workerId, 0, false);
  });
}
```

## Data Models

### New Table: user_settings

```sql
CREATE TABLE user_settings (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  setting_key TEXT NOT NULL, -- 'emailNotifications', 'pushNotifications', 'jobAlertFrequency', etc.
  setting_value TEXT NOT NULL, -- JSON string
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, setting_key)
);

CREATE INDEX idx_user_settings_user_id ON user_settings(user_id);
```

### Modified Table: applications

```sql
ALTER TABLE applications ADD COLUMN match_score DECIMAL(5,2);
-- match_score range: 0.00 to 100.00
```

### New Table: api_request_logs

```sql
CREATE TABLE api_request_logs (
  id SERIAL PRIMARY KEY,
  method TEXT NOT NULL,
  path TEXT NOT NULL,
  status_code INTEGER NOT NULL,
  duration_ms INTEGER NOT NULL,
  user_id TEXT REFERENCES users(id),
  ip_address TEXT,
  timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_api_request_logs_timestamp ON api_request_logs(timestamp DESC);
CREATE INDEX idx_api_request_logs_path ON api_request_logs(path);
```

### New Table: failed_embeddings

```sql
CREATE TABLE failed_embeddings (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL, -- 'profile' or 'job'
  entity_id TEXT NOT NULL,
  error_message TEXT NOT NULL,
  retry_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  last_retry_at TIMESTAMP
);

CREATE INDEX idx_failed_embeddings_entity ON failed_embeddings(entity_type, entity_id);
```

### New Table: email_failures

```sql
CREATE TABLE email_failures (
  id SERIAL PRIMARY KEY,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  error_message TEXT NOT NULL,
  timestamp TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_email_failures_timestamp ON email_failures(timestamp DESC);
```

### Database Indexes (Performance)

```sql
-- Job queries by employer
CREATE INDEX IF NOT EXISTS idx_jobs_employer_id ON jobs(employerId);

-- Application queries by job seeker
CREATE INDEX IF NOT EXISTS idx_applications_job_seeker_id ON applications(jobSeekerId);

-- Application queries by job
CREATE INDEX IF NOT EXISTS idx_applications_job_id ON applications(jobId);

-- Profile lookups
CREATE INDEX IF NOT EXISTS idx_job_seeker_profiles_user_id ON job_seeker_profiles(userId);
CREATE INDEX IF NOT EXISTS idx_employer_profiles_user_id ON employer_profiles(userId);

-- Notification queries
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(userId);

-- Saved jobs queries
CREATE INDEX IF NOT EXISTS idx_saved_jobs_job_seeker_id ON savedJobs(jobSeekerId);
```

## Error Handling

### Frontend Error Handling

**Request Timeout Wrapper:**

```typescript
// src/frontend/lib/api-client.ts (NEW)
export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = 30000
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  
  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
    });
    clearTimeout(timeout);
    return response;
  } catch (error) {
    clearTimeout(timeout);
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('Request timed out. Please try again.');
    }
    throw error;
  }
}
```

**OAuth Session Expiry Handling:**

```typescript
// src/frontend/lib/auth-interceptor.ts (NEW)
export async function fetchWithAuth(url: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetchWithTimeout(url, {
    ...options,
    credentials: 'include',
  });
  
  if (response.status === 401) {
    const body = await response.json().catch(() => ({}));
    if (body.code === 'session_expired') {
      // Store current path for redirect after login
      localStorage.setItem('redirect_after_login', window.location.pathname);
      // Redirect to login with message
      window.location.href = '/login?reason=session_expired';
      throw new Error('Session expired');
    }
  }
  
  return response;
}
```

### Backend Error Handling

**Rate Limiter Fallback:**

```typescript
// src/backend/lib/middleware/rate-limit.ts (MODIFY)
export async function checkRateLimit(
  identifier: string,
  limiter: Ratelimit | null
): Promise<{ success: boolean; remaining: number; reset: number }> {
  if (!limiter) {
    console.warn('Rate limiter not configured - using fallback (no protection)');
    // In production, this should use an in-memory rate limiter
    return { success: true, remaining: 100, reset: Date.now() + 60000 };
  }
  // ... existing code
}
```

**Embedding Failure Recovery:**

```typescript
// src/backend/lib/workers/embedding-worker.ts (MODIFY)
worker.on('failed', async (job, error) => {
  await sql`
    INSERT INTO failed_embeddings (id, entity_type, entity_id, error_message, retry_count)
    VALUES (${generateId()}, ${job.data.type}, ${job.data.id}, ${error.message}, 1)
    ON CONFLICT (entity_type, entity_id) 
    DO UPDATE SET 
      retry_count = failed_embeddings.retry_count + 1,
      error_message = ${error.message},
      last_retry_at = NOW()
  `;
});
```

**Resume Upload Error Handling:**

```typescript
// /app/api/resume/upload/route.ts (MODIFY)
export async function POST(req: NextRequest): Promise<NextResponse> {
  const config = getStorageConfig();
  if (!config) {
    return NextResponse.json(
      { error: 'Resume upload is not configured. Please contact support.' },
      { status: 503 }
    );
  }
  // ... existing upload logic
}
```

## Testing Strategy

This feature requires comprehensive testing across three layers: unit tests for business logic, integration tests for API endpoints, and property-based tests for algorithms with universal properties.

### Unit Tests (Vitest)

**Test Organization:**
- Location: `src/tests/unit/`
- Framework: Vitest with @testing-library
- Coverage target: 60% of backend services
- Run command: `npm run test:unit`

**Test Categories:**

1. **Authentication Token Tests**
   - Token generation produces valid JWT
   - Token validation rejects expired tokens
   - Token validation rejects tampered tokens
   - Refresh token flow maintains user session

2. **Embedding Generation Tests**
   - Text normalization removes special characters
   - Empty text returns null embedding
   - Embedding vector has correct dimensions (384)
   - Failed embedding is logged to failed_embeddings table

3. **Match Scoring Tests**
   - Perfect skill match returns score 90-100
   - Partial skill match returns score 40-70
   - No skill overlap returns score 0-20
   - Experience level mismatch reduces score by 10-20

4. **Search Ranking Tests**
   - Exact title match appears first
   - Recent jobs ranked higher than old jobs
   - Inactive jobs excluded from results
   - User's saved jobs boosted in ranking

5. **Skill Gap Analysis Tests**
   - Market mode aggregates skills from all active jobs
   - Job mode returns skills from specific job
   - Missing skills exclude user's existing skills
   - Skills ranked by demand (job count)

### Integration Tests

**Test Organization:**
- Location: `src/tests/integration/`
- Framework: Vitest with supertest for API testing
- Database: Test database or in-memory SQLite
- Run command: `npm run test:integration`

**Test Scenarios:**

1. **Job Recommendation Flow**
   - Create user with skills
   - Create jobs with matching skills
   - Request recommendations
   - Verify top matches returned
   - Verify match scores calculated

2. **Application Submission Flow**
   - Create job seeker and job
   - Submit application with cover letter
   - Verify application stored with match_score
   - Verify employer receives notification
   - Verify application appears in seeker's dashboard

### Test Data Setup

**Factory Functions:**

```typescript
// src/tests/helpers/factories.ts
export function createTestUser(overrides?: Partial<User>): User {
  return {
    id: generateId(),
    email: `test-${Date.now()}@example.com`,
    name: 'Test User',
    role: 'job_seeker',
    ...overrides,
  };
}

export function createTestJob(employerId: string, overrides?: Partial<Job>): Job {
  return {
    id: generateId(),
    title: 'Software Engineer',
    description: 'Build great software',
    employerId,
    isActive: true,
    ...overrides,
  };
}
```

## Configuration and Deployment

### Environment Variables

**New Required Variables:**

```bash
# PostHog Analytics
NEXT_PUBLIC_POSTHOG_KEY=phc_...
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# Redis (for rate limiting)
UPSTASH_REDIS_REST_URL=https://...
UPSTASH_REDIS_REST_TOKEN=...

# S3/R2 (for resume uploads)
R2_BUCKET=resumes
R2_ENDPOINT=https://...
R2_ACCESS_KEY_ID=...
R2_SECRET_ACCESS_KEY=...
R2_PUBLIC_URL=https://...
```

### Worker Deployment

**Start Script:**

```json
// package.json
{
  "scripts": {
    "workers": "tsx src/backend/lib/workers/start-workers.ts",
    "dev:workers": "tsx watch src/backend/lib/workers/start-workers.ts"
  }
}
```

**Production Deployment (Vercel):**
- Workers run as separate long-running process
- Use Railway, Render, or dedicated server for workers
- Workers connect to same PostgreSQL and Redis instances
- Health check endpoint: `/api/admin/workers/health`

**README Documentation:**

```markdown
## Running Background Workers

Workers process embeddings, send notifications, and update recommendations.

### Development
```bash
npm run dev:workers
```

### Production
Workers must run as a separate process:
```bash
npm run workers
```

Or use a process manager:
```bash
pm2 start npm --name "workers" -- run workers
```
```

### Database Migration Strategy

**Migration Order:**
1. Add `match_score` column to applications (nullable)
2. Create `user_settings` table
3. Create `api_request_logs` table
4. Create `failed_embeddings` table
5. Create `email_failures` table
6. Add indexes to existing tables
7. Backfill `match_score` for existing applications (async job)

**Migration Files:**

```sql
-- migrations/001_add_match_score.sql
ALTER TABLE applications ADD COLUMN match_score DECIMAL(5,2);

-- migrations/002_create_user_settings.sql
CREATE TABLE user_settings (...);

-- migrations/003_create_api_logs.sql
CREATE TABLE api_request_logs (...);

-- migrations/004_add_indexes.sql
CREATE INDEX idx_jobs_employer_id ON jobs(employerId);
...
```

## Monitoring and Observability

### Metrics Collection

**API Request Logging Middleware:**

```typescript
// src/backend/lib/middleware/api-logger.ts (NEW)
export function apiLoggerMiddleware(handler: NextApiHandler): NextApiHandler {
  return async (req, res) => {
    const start = Date.now();
    const originalSend = res.send;
    
    res.send = function(data) {
      const duration = Date.now() - start;
      logApiRequest({
        method: req.method,
        path: req.url,
        statusCode: res.statusCode,
        durationMs: duration,
        userId: req.user?.id,
        ipAddress: req.headers['x-forwarded-for'] || req.socket.remoteAddress,
      });
      return originalSend.call(this, data);
    };
    
    return handler(req, res);
  };
}
```

### Worker Health Dashboard

**Admin API Endpoint:**

```typescript
// /app/api/admin/workers/health/route.ts (NEW)
export async function GET(req: NextRequest): Promise<NextResponse> {
  const workers = workerMonitor.getAllWorkerHealth();
  const unhealthy = workerMonitor.getUnhealthyWorkers();
  
  return NextResponse.json({
    workers,
    unhealthy,
    summary: {
      total: workers.length,
      active: workers.filter(w => w.status === 'active').length,
      failed: workers.filter(w => w.status === 'failed').length,
      stopped: workers.filter(w => w.status === 'stopped').length,
    },
  });
}
```

### Email Failure Monitoring

**Admin API Endpoint:**

```typescript
// /app/api/admin/email-failures/route.ts (NEW)
export async function GET(req: NextRequest): Promise<NextResponse> {
  const last24h = new Date(Date.now() - 24 * 60 * 60 * 1000);
  
  const failures = await sql`
    SELECT * FROM email_failures
    WHERE timestamp > ${last24h}
    ORDER BY timestamp DESC
    LIMIT 100
  `;
  
  const count = await sql`
    SELECT COUNT(*) as count FROM email_failures
    WHERE timestamp > ${last24h}
  `;
  
  return NextResponse.json({
    failures,
    count: count[0].count,
  });
}
```

## Security Considerations

### Rate Limiting Enhancement

**Fallback In-Memory Rate Limiter:**

```typescript
// src/backend/lib/middleware/memory-rate-limiter.ts (NEW)
class MemoryRateLimiter {
  private requests: Map<string, number[]> = new Map();
  
  check(identifier: string, maxRequests: number, windowMs: number): boolean {
    const now = Date.now();
    const windowStart = now - windowMs;
    
    const timestamps = this.requests.get(identifier) || [];
    const recentRequests = timestamps.filter(t => t > windowStart);
    
    if (recentRequests.length >= maxRequests) {
      return false;
    }
    
    recentRequests.push(now);
    this.requests.set(identifier, recentRequests);
    return true;
  }
}
```

### Input Validation

**Settings API Validation:**

```typescript
const notificationSettingsSchema = z.object({
  emailNotifications: z.boolean(),
  pushNotifications: z.boolean(),
  jobAlertFrequency: z.enum(['instant', 'daily', 'weekly', 'off']),
});

const privacySettingsSchema = z.object({
  anonymousMode: z.boolean(),
  showProfileInSearch: z.boolean(),
});
```

## Performance Optimizations

### Database Query Optimization

**Indexed Queries:**
- All foreign key columns now have indexes
- Notification queries use userId index
- Application queries use composite indexes on (jobSeekerId, status)
- Job queries use (employerId, isActive) composite index

**Query Result Caching:**
- Cache recommendations for 5 minutes
- Cache admin metrics for 1 minute
- Cache skill gap analysis for 10 minutes

### Frontend Performance

**Code Splitting:**
- Settings page loads independently
- Resume report page loads independently
- Admin dashboard loads independently

**Request Batching:**
- Batch multiple settings updates into single request
- Debounce search queries by 300ms

## PostHog Integration

### Event Tracking

**Key Events to Track:**

```typescript
// src/frontend/lib/posthog.ts (NEW)
import posthog from 'posthog-js';

export function initPostHog() {
  if (typeof window !== 'undefined' && process.env.NEXT_PUBLIC_POSTHOG_KEY) {
    posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY, {
      api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST,
      loaded: (ph) => {
        if (process.env.NODE_ENV === 'development') ph.opt_out_capturing();
      },
    });
  }
}

export function trackEvent(eventName: string, properties?: Record<string, any>) {
  if (typeof window !== 'undefined') {
    posthog.capture(eventName, properties);
  }
}
```

**Events:**
- `job_applied`: User submits job application
- `job_saved`: User saves job
- `profile_updated`: User updates profile
- `search_performed`: User performs job search
- `recommendation_viewed`: User views recommendations
- `settings_updated`: User changes settings

## Career Roadmap Enhancement

### Dynamic Roadmap Generation

**Roadmap Service:**

```typescript
// src/backend/lib/career/roadmap-service.ts (MODIFY)
export async function generateRoadmap(jobTitle: string, userSkills: string[]): Promise<Roadmap> {
  // 1. Check for exact match in hardcoded roadmaps
  const exactMatch = ROADMAP_TEMPLATES[jobTitle.toLowerCase()];
  if (exactMatch) return exactMatch;
  
  // 2. Find similar job titles using fuzzy matching
  const similarTitle = findSimilarTitle(jobTitle);
  if (similarTitle) return ROADMAP_TEMPLATES[similarTitle];
  
  // 3. Generate generic roadmap based on job market data
  const marketSkills = await getTopSkillsForJobTitle(jobTitle);
  const missingSkills = marketSkills.filter(s => !userSkills.includes(s));
  
  return {
    stages: [
      { level: 'entry', skills: missingSkills.slice(0, 5), years: '0-2' },
      { level: 'mid', skills: missingSkills.slice(5, 10), years: '2-5' },
      { level: 'senior', skills: missingSkills.slice(10, 15), years: '5+' },
    ],
  };
}
```

## Search Analytics Pagination

**Paginated Query:**

```typescript
// /app/api/search/analytics/route.ts (MODIFY)
export async function GET(req: NextRequest): Promise<NextResponse> {
  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get('page') || '1');
  const limit = parseInt(searchParams.get('limit') || '50');
  const offset = (page - 1) * limit;
  
  const events = await sql`
    SELECT * FROM search_events
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  
  const [{ count }] = await sql`SELECT COUNT(*) as count FROM search_events`;
  
  return NextResponse.json({
    events,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit),
    },
  });
}
```

## Summary

This design provides a comprehensive solution to all 21 identified issues:

**Wave 1 (Critical Fixes):** Restores broken functionality by adding missing API routes, fixing SQL queries, and implementing error handling.

**Wave 2 (Missing Features):** Adds database indexes, PostHog integration, interview persistence, worker automation, and enhanced analytics.

**Wave 3 (Test Coverage):** Establishes comprehensive test suite with unit tests, integration tests, and coverage targets.

Each component is designed for independent deployment, allowing incremental rollout while maintaining system stability. The architecture prioritizes backward compatibility, graceful degradation, and clear error messaging to minimize user impact during implementation.
