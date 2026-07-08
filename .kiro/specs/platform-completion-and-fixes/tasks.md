# Implementation Plan: Platform Completion and Critical Fixes

## Overview

This implementation plan addresses 21 critical issues organized into 3 waves:
- **Wave 1 (Tasks 1-10):** Critical fixes for broken functionality
- **Wave 2 (Tasks 11-20):** Missing features and infrastructure
- **Wave 3 (Tasks 21):** Comprehensive test coverage

Each wave can be deployed independently, allowing incremental rollout while maintaining system stability.

## Tasks

### WAVE 1: CRITICAL FIXES

- [x] 1. Create User Settings API endpoints
  - [x] 1.1 Create notification settings GET/PUT endpoints
    - Create `/app/api/user/settings/notifications/route.ts`
    - Implement GET handler to fetch notification settings from `user_settings` table
    - Implement PUT handler to upsert notification settings
    - Add Zod validation for request body
    - _Requirements: 1.1, 1.2_
  
  - [x] 1.2 Create privacy settings GET/PUT endpoints
    - Create `/app/api/user/settings/privacy/route.ts`
    - Implement GET handler to fetch privacy settings
    - Implement PUT handler to update `job_seeker_profiles.isAnonymous` and upsert to `user_settings`
    - Add Zod validation for request body
    - _Requirements: 1.1, 1.2_
  
  - [x] 1.3 Create user_settings database table
    - Create migration file `src/backend/db/migrations/001_create_user_settings.sql`
    - Define table schema: id, user_id, setting_key, setting_value, created_at, updated_at
    - Add unique constraint on (user_id, setting_key)
    - Add index on user_id
    - Add to Drizzle schema in `src/backend/db/schema.ts`
    - _Requirements: 1.1, 1.2_

- [x] 2. Fix Admin Metrics to return real data
  - [x] 2.1 Create API request logging infrastructure
    - Create `api_request_logs` table migration
    - Create `src/backend/lib/middleware/api-logger.ts` middleware
    - Log method, path, status_code, duration_ms, user_id, ip_address, timestamp
    - _Requirements: 2.1, 2.2, 2.3, 20.1_
  
  - [x] 2.2 Create metrics collector service
    - Create `src/backend/lib/monitoring/metrics-collector.ts`
    - Implement `getApiMetrics()` to query `api_request_logs` table
    - Calculate p50, p95, p99 latency percentiles from recent requests
    - Calculate requests per minute from timestamp distribution
    - Calculate error rate from status codes >= 500
    - _Requirements: 2.1, 2.2, 2.3_
  
  - [x] 2.3 Update admin metrics route to use real data
    - Modify `/app/api/admin/metrics/route.ts`
    - Replace hardcoded values with `metricsCollector.getApiMetrics()`
    - Maintain response format for backward compatibility
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

- [x] 3. Add match_score column to applications table
  - [x] 3.1 Create database migration for match_score
    - Create migration file `002_add_match_score_to_applications.sql`
    - Add `match_score DECIMAL(5,2)` column to applications table
    - Update Drizzle schema to include match_score field
    - _Requirements: 3.1, 3.2_
  
  - [x] 3.2 Update application creation to include match_score
    - Modify `/app/api/applications/route.ts` POST handler
    - Call match scoring service when creating application
    - Store computed match_score in database
    - _Requirements: 3.2_
  
  - [x] 3.3 Fix admin health route SQL query
    - Modify `/app/api/admin/health/route.ts`
    - Remove reference to non-existent match_score column in health check query
    - Update query to use newly added match_score column correctly
    - Handle NULL match_score values gracefully
    - _Requirements: 3.3, 3.4_
  
  - [x] 3.4 Fix employer analytics to use match_score
    - Modify `/app/api/employer/analytics/route.ts`
    - Replace hardcoded `averageMatch: 0` with actual calculation from match_score column
    - Handle NULL values with COALESCE or filtering
    - Display average match score with 2 decimal places
    - _Requirements: 3.3, 3.4, 6.1, 6.2, 6.3, 6.4_

- [x] 4. Create Job Recommendations API endpoint
  - [x] 4.1 Create recommendations/jobs route
    - Create `/app/api/recommendations/jobs/route.ts`
    - Implement GET handler with `limit` query parameter (default 10)
    - Call existing `recommendationEngine.getRecommendationsForUser(userId, limit)`
    - Map results to format: `{ id, title, company, location, matchScore }`
    - Return `{ recommendations: JobRecommendation[] }`
    - _Requirements: 4.1, 4.2_
  
  - [x] 4.2 Verify resume report integration
    - Test `/profile/resume-report` page with new endpoint
    - Verify "Top Job Matches" section displays correctly
    - Verify match scores display correctly
    - Handle empty recommendations gracefully
    - _Requirements: 4.2, 4.3, 4.4_

- [x] 5. Fix skill gap market mode
  - [x] 5.1 Modify skill-gap route to handle market mode
    - Modify `/app/api/matching/skill-gap/route.ts` (or `/app/api/skill-gap/route.ts`)
    - Check if `jobId === "market"`
    - If market mode, query skills across all active jobs
    - If specific job, query skills for that job ID
    - Return missing skills ranked by demand (job count)
    - _Requirements: 7.1, 7.2, 7.3, 7.4_
  
  - [x] 5.2 Update skill gap analysis service
    - Modify `src/backend/lib/ai/skill-gap-analysis.ts` (or `src/backend/lib/matching/skill-gap.ts`)
    - Add `analyzeMarketSkillGap(userId)` function
    - Query all active jobs and aggregate required skills
    - Compare against user's skills
    - Return missing skills with demand count
    - _Requirements: 7.1, 7.2, 7.3, 7.4_

- [x] 6. Implement Worker Health Registration
  - [x] 6.1 Register embedding worker
    - Modify `src/backend/lib/workers/embedding-worker.ts`
    - Import `workerMonitor` from `src/backend/lib/monitoring/worker-health.ts`
    - Call `workerMonitor.registerWorker(workerId, 'embeddings')` on startup
    - Update status on job completion and failure
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [x] 6.2 Register notification worker
    - Modify `src/backend/lib/workers/notification-worker.ts`
    - Register with `workerMonitor.registerWorker(workerId, 'notifications')`
    - Update activity timestamps on job processing
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [x] 6.3 Register recommendation worker
    - Modify `src/backend/lib/workers/recommendation-worker.ts`
    - Register with `workerMonitor.registerWorker(workerId, 'recommendations')`
    - Update activity timestamps on job processing
    - _Requirements: 5.1, 5.2, 5.3, 5.4_
  
  - [x] 6.4 Create admin worker health endpoint
    - Create `/app/api/admin/workers/health/route.ts`
    - Return `workerMonitor.getAllWorkerHealth()`
    - Return summary statistics (total, active, failed, stopped)
    - _Requirements: 5.2_

- [x] 7. Implement Rate Limiter Fallback
  - [x] 7.1 Create in-memory rate limiter
    - Create `src/backend/lib/middleware/memory-rate-limiter.ts`
    - Implement `MemoryRateLimiter` class with request tracking
    - Store request timestamps by identifier
    - Clean up old timestamps periodically
    - _Requirements: 8.1, 8.2, 8.3_
  
  - [x] 7.2 Update rate-limit middleware
    - Modify `src/backend/lib/middleware/rate-limit.ts`
    - Add warning log when Redis not configured
    - Use `MemoryRateLimiter` as fallback instead of returning success
    - Maintain existing Redis-based rate limiting when configured
    - _Requirements: 8.1, 8.2, 8.3, 8.4_

- [x] 8. Implement Embedding Failure Recovery
  - [x] 8.1 Create failed_embeddings table
    - Create migration `003_create_failed_embeddings.sql`
    - Define table: id, entity_type, entity_id, error_message, retry_count, created_at, last_retry_at
    - Add index on (entity_type, entity_id)
    - Add to Drizzle schema
    - _Requirements: 9.1, 9.2_
  
  - [x] 8.2 Log embedding failures to database
    - Modify `src/backend/lib/workers/embedding-worker.ts`
    - On job failure, insert/update record in `failed_embeddings` table
    - Increment retry_count on subsequent failures
    - Store error message and timestamp
    - _Requirements: 9.1, 9.2_
  
  - [x] 8.3 Create admin failed embeddings endpoint
    - Create `/app/api/admin/embeddings/failed/route.ts`
    - Query `failed_embeddings` table
    - Return list of failed embeddings with details
    - Add pagination support
    - _Requirements: 9.3_
  
  - [x] 8.4 Implement retry mechanism
    - Add `POST /app/api/admin/embeddings/retry` endpoint
    - Accept entity_id and entity_type
    - Re-queue job for processing
    - Clear failed_embeddings record on success
    - _Requirements: 9.4_

- [x] 9. Fix Resume Upload Error Handling
  - [x] 9.1 Add configuration check to resume upload
    - Modify `/app/api/resume/upload/route.ts` (or wherever resume upload is handled)
    - Check `getStorageConfig()` at start of handler
    - Return 503 error with clear message if not configured
    - Include configuration instructions in error message
    - _Requirements: 10.1, 10.2_
  
  - [x] 9.2 Update frontend to handle upload errors
    - Modify resume upload component
    - Display clear error message on 503 response
    - Show configuration help text to user
    - Don't show "upload successful" message on error
    - _Requirements: 10.2, 10.3_
  
  - [x] 9.3 Add file validation
    - Add file type validation (PDF, DOCX only)
    - Add file size validation (max 5MB)
    - Return 400 error for invalid files
    - Display validation errors to user
    - _Requirements: 10.4_

- [x] 10. Checkpoint - Verify Wave 1 fixes
  - Verify all API endpoints return correct responses
  - Verify admin dashboard shows real metrics
  - Verify settings page saves successfully
  - Verify resume report shows job recommendations
  - Verify worker health monitoring displays active workers
  - Run manual smoke tests on each fixed feature
  - Ensure all tests pass, ask the user if questions arise.

### WAVE 2: MISSING FEATURES & INFRASTRUCTURE

- [x] 11. Add Database Indexes for Performance
  - [x] 11.1 Create index migration
    - Create migration `004_add_performance_indexes.sql`
    - Add index on `jobs(employerId)`
    - Add index on `applications(jobSeekerId)`
    - Add index on `applications(jobId)`
    - Add index on `job_seeker_profiles(userId)`
    - Add index on `employer_profiles(userId)`
    - Add index on `notifications(userId)`
    - Add index on `savedJobs(jobSeekerId)`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_
  
  - [x] 11.2 Verify query performance improvement
    - Run EXPLAIN ANALYZE on dashboard queries
    - Verify indexes are being used
    - Measure query time before/after
    - Document performance improvements
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7_

- [x] 12. Integrate PostHog Analytics
  - [x] 12.1 Add PostHog SDK to frontend
    - Install `posthog-js` package
    - Create `src/frontend/lib/posthog.ts`
    - Implement `initPostHog()` function
    - Add initialization to `app/layout.tsx`
    - _Requirements: 12.1, 12.2_
  
  - [x] 12.2 Implement event tracking
    - Create `trackEvent(eventName, properties)` helper
    - Add event tracking for job applications
    - Add event tracking for profile updates
    - Add event tracking for search queries
    - Add event tracking for job saves
    - Add event tracking for recommendation views
    - Add user identification with user ID
    - _Requirements: 12.2, 12.3, 12.4_
  
  - [x] 12.3 Add graceful degradation
    - Check for PostHog configuration before tracking
    - Don't block user actions if PostHog fails
    - Log errors but continue execution
    - Opt-out in development environment
    - _Requirements: 12.5_

- [x] 13. Implement Interview Scheduling Persistence
  - [x] 13.1 Verify interviews table exists
    - Check `src/backend/db/schema.ts` for `interviews` table definition
    - Table already defined in schema (confirmed from audit)
    - Verify migration exists or create if needed
    - _Requirements: 13.1_
  
  - [x] 13.2 Create interview API routes
    - Create `/app/api/interviews/route.ts` for GET and POST
    - Implement GET to fetch interviews for employer or candidate
    - Implement POST to create new interview
    - Add Zod validation for interview data
    - _Requirements: 13.2_
  
  - [x] 13.3 Add update interview route
    - Create `/app/api/interviews/[id]/route.ts`
    - Implement PUT to update interview status and notes
    - Implement PATCH to add rating after completion
    - Add authorization checks (only employer can update)
    - _Requirements: 13.3_
  
  - [x] 13.4 Update interview scheduling UI
    - Modify `/app/employer/interviews/page.tsx`
    - Replace mock data with API calls
    - Add error handling for failed requests
    - Add loading states
    - _Requirements: 13.2, 13.3_

- [x] 14. Add Frontend Request Timeout Protection
  - [x] 14.1 Create API client with timeout
    - Create `src/frontend/lib/api-client.ts`
    - Implement `fetchWithTimeout(url, options, timeoutMs)` function
    - Use AbortController to cancel requests after 30 seconds
    - Throw user-friendly error message on timeout
    - _Requirements: 14.1, 14.2_
  
  - [x] 14.2 Create auth interceptor
    - Create `src/frontend/lib/auth-interceptor.ts`
    - Implement `fetchWithAuth(url, options)` wrapper
    - Handle 401 with session_expired code
    - Store redirect path and navigate to login
    - _Requirements: 14.3, 19.1, 19.2, 19.3_
  
  - [x] 14.3 Replace fetch calls in frontend
    - Update all `fetch()` calls in components to use `fetchWithAuth()`
    - Add retry UI for timed-out requests
    - Display timeout error messages
    - _Requirements: 14.1, 14.2, 14.3, 14.4_

- [x] 15. Document and Automate Worker Deployment
  - [x] 15.1 Update README with worker instructions
    - Add "Running Background Workers" section
    - Document development command: `npm run dev:workers`
    - Document production command: `npm run workers`
    - Add PM2 example configuration
    - Document environment variables needed
    - _Requirements: 15.1_
  
  - [x] 15.2 Create worker start script
    - Add `"workers"` script to package.json
    - Script runs `tsx src/backend/lib/workers/start-workers.ts`
    - Add `"dev:workers"` with watch mode
    - _Requirements: 15.2_
  
  - [x] 15.3 Create worker health check endpoint
    - Create `/app/api/health/workers/route.ts`
    - Return worker status summary
    - Include last activity timestamps
    - Include processed job counts
    - _Requirements: 15.4_
  
  - [x] 15.4 Add deployment documentation
    - Document Railway/Render deployment for workers
    - Document environment variable configuration
    - Document monitoring and alerting setup
    - _Requirements: 15.3_

- [x] 16. Expand Career Roadmap Data
  - [x] 16.1 Create dynamic roadmap generation
    - Modify `src/shared/career/roadmaps.ts` (or wherever roadmap data is stored)
    - Add `generateRoadmap(jobTitle, userSkills)` function
    - Query market skills for unmapped job titles
    - Generate generic roadmap based on skill data
    - _Requirements: 16.1, 16.2_
  
  - [x] 16.2 Add fuzzy matching for similar titles
    - Implement fuzzy string matching (use `fuse.js` or similar)
    - Match similar job titles to existing roadmaps
    - Fall back to generic roadmap if no match
    - _Requirements: 16.2_
  
  - [x] 16.3 Update roadmap API
    - Modify `/app/api/career/roadmap/route.ts`
    - Use dynamic generation for unmapped roles
    - Include skills, certifications, and experience levels
    - _Requirements: 16.1, 16.2, 16.3_
  
  - [x] 16.4 Create admin roadmap management
    - Create `/app/api/admin/roadmaps/route.ts`
    - Allow admins to add new roadmap templates
    - Allow admins to edit existing templates
    - Store custom roadmaps in database
    - _Requirements: 16.4_

- [x] 17. Add Search Analytics Pagination
  - [x] 17.1 Update search analytics API
    - Modify `/app/api/search/analytics/route.ts`
    - Accept `page` and `limit` query parameters
    - Default limit to 50 events
    - Calculate offset from page and limit
    - Return total count for pagination
    - Order by timestamp descending
    - _Requirements: 17.1, 17.2, 17.3, 17.4_
  
  - [x] 17.2 Update admin analytics page
    - Modify `/app/admin/...` (wherever search analytics are displayed)
    - Add pagination controls
    - Display total count and pages
    - Handle page navigation
    - _Requirements: 17.1, 17.2, 17.3, 17.4_

- [x] 18. Implement Email Failure Monitoring
  - [x] 18.1 Create email_failures table
    - Create migration `005_create_email_failures.sql`
    - Define table: id, recipient, subject, error_message, timestamp
    - Add index on timestamp
    - Add to Drizzle schema
    - _Requirements: 18.1, 18.2_
  
  - [x] 18.2 Log email failures
    - Modify `src/backend/lib/email/send.ts`
    - Catch email send failures
    - Insert failure record into `email_failures` table
    - Log error with context
    - _Requirements: 18.1, 18.2_
  
  - [x] 18.3 Create email failures API
    - Create `/app/api/admin/email-failures/route.ts`
    - Query failures from last 24 hours
    - Return count and list of failures
    - Add pagination support
    - _Requirements: 18.3, 18.4_
  
  - [x] 18.4 Add to admin dashboard
    - Update admin dashboard to display email failure count
    - Show alert if failures exceed threshold
    - Add link to view failure details
    - _Requirements: 18.3, 18.4_

- [x] 19. Handle OAuth Session Expiry
  - [x] 19.1 Update API error responses
    - Modify auth middleware to detect expired refresh tokens
    - Return 401 with `{ code: 'session_expired' }` on expiry
    - Clear server-side session data
    - _Requirements: 19.1_
  
  - [x] 19.2 Update frontend auth interceptor
    - Already handled in task 14.2
    - Verify session_expired detection works
    - Test redirect flow
    - _Requirements: 19.1, 19.2, 19.3_
  
  - [x] 19.3 Add session restore after re-auth
    - Store current page path in localStorage on expiry
    - Read path after successful login
    - Redirect user back to original page
    - Clear stored path after redirect
    - _Requirements: 19.4_

- [x] 20. Checkpoint - Verify Wave 2 features
  - Verify database indexes improve query performance
  - Verify PostHog events are being tracked
  - Verify interview scheduling persists data
  - Verify frontend timeout protection works
  - Verify workers auto-start in deployment
  - Verify career roadmaps work for all roles
  - Verify search analytics pagination works
  - Verify email failures are monitored
  - Verify session expiry redirects to login
  - Ensure all tests pass, ask the user if questions arise.

### WAVE 3: TEST COVERAGE

- [x] 21. Implement Comprehensive Test Coverage
  - [x] 21.1 Setup test infrastructure
    - Install Vitest and testing libraries if not already installed
    - Create test database configuration
    - Create test helper utilities in `src/tests/helpers/`
    - Create factory functions for test data
    - _Requirements: 21.1_
  
  - [x] 21.2 Write authentication token tests
    - Create `src/tests/unit/auth/tokens.test.ts`
    - Test token generation produces valid JWT
    - Test token validation rejects expired tokens
    - Test token validation rejects tampered tokens
    - Test refresh token flow
    - _Requirements: 21.1_
  
  - [x] 21.3 Write embedding generation tests
    - Create `src/tests/unit/ai/embeddings.test.ts`
    - Test text normalization
    - Test empty text handling
    - Test embedding vector dimensions
    - Test failed embedding logging
    - _Requirements: 21.2_
  
  - [x] 21.4 Write match scoring tests
    - Create `src/tests/unit/matching/scoring.test.ts`
    - Test perfect skill match
    - Test partial skill match
    - Test no skill overlap
    - Test experience level impact
    - _Requirements: 21.3_
  
  - [x] 21.5 Write search ranking tests
    - Create `src/tests/unit/search/ranking.test.ts`
    - Test exact title match ranking
    - Test recency boost
    - Test inactive job exclusion
    - Test saved job boost
    - _Requirements: 21.4_
  
  - [x] 21.6 Write skill gap analysis tests
    - Create `src/tests/unit/matching/skill-gap.test.ts`
    - Test market mode aggregation
    - Test job-specific mode
    - Test missing skill identification
    - Test demand ranking
    - _Requirements: 21.5_
  
  - [x] 21.7 Write job recommendation integration test
    - Create `src/tests/integration/recommendations.test.ts`
    - Create test user with skills
    - Create test jobs with matching skills
    - Request recommendations via API
    - Verify top matches returned with scores
    - _Requirements: 21.6_
  
  - [x] 21.8 Write application submission integration test
    - Create `src/tests/integration/applications.test.ts`
    - Create test job seeker and job
    - Submit application via API
    - Verify application stored with match_score
    - Verify notification sent
    - Verify application in dashboard
    - _Requirements: 21.7_
  
  - [x] 21.9 Measure and report test coverage
    - Run `npm run test:coverage`
    - Generate coverage report
    - Verify 60% coverage target achieved
    - Document coverage gaps for future work
    - _Requirements: 21.8_

- [ ] 22. Final Checkpoint - Complete System Verification
  - Run full test suite: `npm run test`
  - Run integration tests: `npm run test:integration`
  - Verify all 21 issues are resolved
  - Perform end-to-end smoke tests on all features
  - Document any remaining issues or technical debt
  - Update IMPLEMENTATION_STATUS.md with completion status
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP (none in this spec - all tasks are required fixes)
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation at wave boundaries
- Waves can be deployed independently to production
- Database migrations should be run before deploying code changes
- Workers must be restarted after deployment for changes to take effect
- Test coverage target is 60% - focus on critical business logic first
