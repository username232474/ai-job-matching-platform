# Requirements Document: Platform Completion and Critical Fixes

## Introduction

This specification addresses 21 critical issues discovered during a comprehensive platform audit. The issues span broken API endpoints, missing database columns, incomplete features, infrastructure gaps, and zero test coverage. These fixes are essential for platform stability, data integrity, and production readiness.

## Glossary

- **System**: The AI Job Matching Platform (complete Next.js application)
- **Settings_API**: The user settings management API endpoints
- **Admin_Dashboard**: The administrative monitoring and health dashboard
- **Resume_Report**: The AI-powered resume analysis and career intelligence feature
- **Worker_Monitor**: The background job queue monitoring system
- **Rate_Limiter**: The authentication brute-force protection mechanism
- **Embedding_Worker**: The background job that generates AI embeddings for profiles and jobs
- **Resume_Uploader**: The component responsible for storing resume files
- **Database**: The PostgreSQL database with pgvector extension
- **Property_Test**: A test that validates universal properties across generated inputs
- **Unit_Test**: A test that validates specific behavior with concrete examples
- **Integration_Test**: A test that validates end-to-end behavior with external dependencies
- **PostHog**: The product analytics and behavioral tracking service
- **OAuth_Session**: The refresh token used for maintaining authenticated user sessions

## Requirements

### Requirement 1: User Settings Persistence

**User Story:** As a user, I want my notification and privacy settings to persist across sessions, so that I don't have to reconfigure them every time I log in.

#### Acceptance Criteria

1. WHEN a user saves notification settings, THE Settings_API SHALL persist the settings to the Database and return success
2. WHEN a user saves privacy settings, THE Settings_API SHALL persist the settings to the Database and return success
3. WHEN a user loads the settings page, THE System SHALL retrieve and display their current settings from the Database
4. IF Settings_API endpoints are missing, THEN THE System SHALL return a 404 error with a descriptive message

### Requirement 2: Real Admin Performance Metrics

**User Story:** As an admin, I want to see real performance metrics from the live system, so that I can detect and respond to performance degradation.

#### Acceptance Criteria

1. WHEN the admin dashboard requests metrics, THE Admin_Dashboard SHALL compute and return actual latency percentiles from recent API requests
2. WHEN the admin dashboard requests metrics, THE Admin_Dashboard SHALL compute and return actual requests per minute from recent logs
3. WHEN the admin dashboard requests metrics, THE Admin_Dashboard SHALL compute and return actual error rate from recent logs
4. THE Admin_Dashboard SHALL NOT return hardcoded performance values

### Requirement 3: Correct Database Schema for Match Scores

**User Story:** As an employer, I want to see accurate match scores for applicants, so that I can prioritize reviewing the best candidates.

#### Acceptance Criteria

1. THE Database SHALL include a match_score column in the applications table
2. WHEN an application is created with a match score, THE System SHALL store the match score in the applications table
3. WHEN employer analytics are requested, THE System SHALL calculate average match score from actual application data
4. WHEN admin health checks query applications, THE System SHALL use only columns that exist in the schema

### Requirement 4: Functional Resume Career Intelligence

**User Story:** As a job seeker, I want to see my top job matches in my resume report, so that I can focus my applications on the best opportunities.

#### Acceptance Criteria

1. THE System SHALL provide a /api/recommendations/jobs endpoint that returns job recommendations
2. WHEN Resume_Report requests top matches, THE System SHALL return up to 3 job recommendations with match scores
3. WHEN Resume_Report requests skill gap analysis for market trends, THE System SHALL accept "market" as a valid jobId parameter
4. IF no job matches are available, THEN THE System SHALL return an empty array with success status

### Requirement 5: Worker Health Visibility

**User Story:** As an admin, I want to monitor background worker health, so that I can detect and fix processing delays.

#### Acceptance Criteria

1. WHEN a background worker starts, THE Worker_Monitor SHALL register the worker with its status and metadata
2. WHEN the admin dashboard requests worker status, THE System SHALL return a list of all registered workers
3. WHEN a worker processes a job, THE Worker_Monitor SHALL update the worker's last activity timestamp
4. WHEN a worker stops or crashes, THE Worker_Monitor SHALL mark the worker as inactive

### Requirement 6: Accurate Employer Analytics

**User Story:** As an employer, I want to see accurate analytics about my job postings, so that I can optimize my hiring strategy.

#### Acceptance Criteria

1. WHEN employer analytics are calculated, THE System SHALL use the match_score column from the applications table
2. WHEN no match scores exist for an employer's applications, THE System SHALL return 0 as the average match score
3. THE System SHALL display average match score with two decimal places of precision
4. WHEN calculating analytics, THE System SHALL handle missing match scores gracefully without errors

### Requirement 7: Market-Wide Skill Gap Analysis

**User Story:** As a job seeker, I want to see which in-demand skills I'm missing, so that I can prioritize my learning efforts.

#### Acceptance Criteria

1. WHEN Resume_Report requests skill gap analysis with jobId="market", THE System SHALL analyze skills across all active jobs
2. WHEN market-wide analysis is requested, THE System SHALL return skills present in active jobs but absent from the user's profile
3. WHEN market-wide analysis is requested, THE System SHALL rank missing skills by demand (number of jobs requiring them)
4. THE System SHALL return at least the top 8 missing skills if available

### Requirement 8: Authentication Brute-Force Protection

**User Story:** As a platform operator, I want authentication endpoints protected from brute-force attacks, so that user accounts remain secure.

#### Acceptance Criteria

1. WHEN Rate_Limiter is not configured with Redis, THE System SHALL log a warning and apply fallback protection
2. WHEN authentication requests exceed rate limits, THE Rate_Limiter SHALL block further requests and return a 429 error
3. THE Rate_Limiter SHALL track failed login attempts by IP address and user identifier
4. WHEN Redis is available, THE Rate_Limiter SHALL use Redis for distributed rate limiting

### Requirement 9: Embedding Failure Recovery

**User Story:** As a job seeker, I want my profile to be searchable even if initial AI processing fails, so that I don't miss opportunities.

#### Acceptance Criteria

1. WHEN Embedding_Worker fails to generate an embedding, THE System SHALL mark the profile with a failed_embedding status
2. WHEN Embedding_Worker fails, THE System SHALL log the error with profile/job ID and error details
3. WHEN admin requests failed embeddings, THE System SHALL return a list of all profiles and jobs with failed embeddings
4. THE System SHALL provide a retry mechanism for failed embedding jobs

### Requirement 10: Resume Upload with Error Handling

**User Story:** As a job seeker, I want clear feedback when my resume upload fails, so that I can take corrective action.

#### Acceptance Criteria

1. WHEN Resume_Uploader is not configured with S3/R2, THE System SHALL return a clear error message to the user
2. WHEN resume upload fails, THE System SHALL NOT mark the upload as successful
3. WHEN resume upload succeeds, THE System SHALL return the file URL and update the user's profile
4. THE System SHALL validate file type and size before attempting upload

### Requirement 11: Database Query Performance

**User Story:** As a user, I want fast dashboard load times, so that I can quickly access my job matches and applications.

#### Acceptance Criteria

1. THE Database SHALL include indexes on jobs.employerId for employer dashboard queries
2. THE Database SHALL include indexes on applications.jobSeekerId for candidate dashboard queries
3. THE Database SHALL include indexes on applications.jobId for job application queries
4. THE Database SHALL include indexes on job_seeker_profiles.userId for profile lookups
5. THE Database SHALL include indexes on employer_profiles.userId for employer profile lookups
6. THE Database SHALL include indexes on notifications.userId for notification queries
7. THE Database SHALL include indexes on savedJobs.jobSeekerId for saved jobs queries

### Requirement 12: PostHog Product Analytics

**User Story:** As a product manager, I want behavioral analytics on feature usage, so that I can make data-driven product decisions.

#### Acceptance Criteria

1. THE System SHALL integrate the PostHog SDK for event tracking
2. WHEN a user completes a key action, THE System SHALL send an event to PostHog with relevant properties
3. THE System SHALL track page views, job applications, profile updates, and search queries
4. THE System SHALL identify users by their user ID in PostHog events
5. WHEN PostHog is not configured, THE System SHALL degrade gracefully without blocking user actions

### Requirement 13: Interview Scheduling Persistence

**User Story:** As an employer, I want my scheduled interviews saved permanently, so that I can reference them after server restarts.

#### Acceptance Criteria

1. THE Database SHALL include an interviews table matching the schema definition
2. WHEN an employer schedules an interview, THE System SHALL persist it to the interviews table
3. WHEN an employer views scheduled interviews, THE System SHALL retrieve them from the interviews table
4. THE System SHALL support updating interview status and adding notes after completion

### Requirement 14: Frontend Request Timeout Protection

**User Story:** As a user, I want clear feedback when a request takes too long, so that I'm not stuck with an infinite loading spinner.

#### Acceptance Criteria

1. WHEN a frontend API request exceeds 30 seconds, THE System SHALL cancel the request and show an error message
2. THE System SHALL apply timeout protection to all fetch() calls in the frontend
3. WHEN a timeout occurs, THE System SHALL display a user-friendly error message
4. THE System SHALL allow users to retry timed-out requests

### Requirement 15: Automated Worker Deployment

**User Story:** As a DevOps engineer, I want background workers to start automatically in production, so that embeddings and notifications are processed without manual intervention.

#### Acceptance Criteria

1. THE System SHALL document how to run background workers in the README
2. THE System SHALL provide a start script for running all workers together
3. WHEN deployed to production, THE System SHALL automatically start background workers
4. THE System SHALL provide health check endpoints for worker monitoring

### Requirement 16: Comprehensive Career Roadmap Data

**User Story:** As a job seeker in any career field, I want to see a personalized career roadmap, so that I can plan my professional development.

#### Acceptance Criteria

1. THE System SHALL provide career roadmap data for all major job categories, not just 3 roles
2. WHEN a user requests a roadmap for an unmapped role, THE System SHALL generate a generic roadmap based on skills
3. THE System SHALL include skills, certifications, and experience levels in roadmap data
4. THE System SHALL allow admins to add and edit career roadmap templates

### Requirement 17: Paginated Search Analytics

**User Story:** As an admin, I want to view search analytics efficiently, so that the page doesn't crash with large datasets.

#### Acceptance Criteria

1. WHEN admin requests search analytics, THE System SHALL apply pagination with a default limit of 50 events
2. THE System SHALL accept page and limit query parameters for search analytics
3. THE System SHALL return total count along with paginated results
4. THE System SHALL order search events by timestamp descending

### Requirement 18: Email Failure Visibility

**User Story:** As an admin, I want to monitor email delivery failures, so that I can detect email service outages quickly.

#### Acceptance Criteria

1. WHEN an email fails to send, THE System SHALL increment a failed email counter in a monitoring table
2. THE System SHALL log email failures with recipient, error message, and timestamp
3. WHEN admin dashboard requests email health, THE System SHALL return failed email count for the last 24 hours
4. THE System SHALL provide a list of recent failed emails with details

### Requirement 19: OAuth Session Expiry Handling

**User Story:** As a user, I want to be prompted to re-login when my session expires, so that I understand why I was logged out.

#### Acceptance Criteria

1. WHEN an OAuth refresh token expires, THE System SHALL return a 401 status with a session_expired error code
2. WHEN the frontend receives a session_expired error, THE System SHALL redirect to login with a session expiry message
3. THE System SHALL clear local authentication state when session expires
4. THE System SHALL allow users to preserve their current page and redirect back after re-authentication

### Requirement 20: API Request Logging

**User Story:** As a developer, I want structured logs for API requests, so that I can debug production issues efficiently.

#### Acceptance Criteria

1. THE System SHALL log all API requests with method, path, status code, and duration
2. THE System SHALL log slow queries (>1 second) with additional detail
3. THE System SHALL include request ID in all logs for request correlation
4. WHEN errors occur, THE System SHALL log stack traces and relevant context

### Requirement 21: Comprehensive Test Coverage

**User Story:** As a developer, I want automated tests for core functionality, so that I can refactor with confidence.

#### Acceptance Criteria

1. THE System SHALL include unit tests for authentication token generation and validation
2. THE System SHALL include unit tests for embedding generation logic
3. THE System SHALL include unit tests for match scoring algorithms
4. THE System SHALL include unit tests for search ranking logic
5. THE System SHALL include unit tests for skill gap analysis
6. THE System SHALL include integration tests for job recommendation flow
7. THE System SHALL include integration tests for application submission flow
8. THE System SHALL achieve at least 60% code coverage on backend services
