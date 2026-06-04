# Requirements Document

## Introduction

This document specifies requirements for the **AI Core & Candidate Intelligence** feature of the AI Job Match platform — an enterprise AI-powered job matching system for Ethiopia and East Africa. The platform is built with Next.js 16, TypeScript, PostgreSQL/pgvector, Drizzle ORM, Transformers.js (all-MiniLM-L6-v2, 384-dimension embeddings), BullMQ + Redis, and Material UI.

The feature covers six areas: a complete Hybrid Semantic Search Engine, an Explainable AI Recommendation layer, a multi-layer Recommendation Intelligence upgrade, a Resume Intelligence Pipeline, Candidate Dashboard Intelligence, and an AI Copilot Chat upgrade from regex-based to tool-calling architecture. All components must operate without an external LLM API key and remain behind JWT authentication with RBAC.

**Owner:** AYinadis — Candidate Intelligence & Search Infrastructure domain.

---

## Glossary

- **Hybrid_Search_Engine**: The component that combines semantic, keyword, and behavioral scores to rank job listings for a query or profile.
- **Semantic_Score**: Cosine similarity between two 384-dimension pgvector embeddings, expressed as a value in [0, 1].
- **Keyword_Score**: Term-overlap score between query tokens and job fields (title, description, company), expressed as a value in [0, 1].
- **Behavioral_Score**: Score derived from the user's historical interaction events (clicks, saves, applications) with job categories, expressed as a value in [0, 1].
- **Hybrid_Score**: The weighted composite: `(0.65 × Semantic_Score) + (0.25 × Keyword_Score) + (0.10 × Behavioral_Score)`, expressed as an integer percentage in [0, 100].
- **Match_Explanation**: A structured object containing: `matchScore` (integer, 0–100), `matchedSkills` (list), `missingSkills` (list), `partialSkills` (list), `confidence` (`high` | `medium` | `low`), and `reasonText` (human-readable string).
- **Skill_Gap_Result**: The partition of a job's required skills into three disjoint subsets: matched, partial, and missing — where matched ∪ partial ∪ missing equals the complete set of required skills.
- **Resume_Intelligence_Report**: The structured output of the Resume_Pipeline containing detected skills, match score vs. a target job, missing skills, and career suggestions.
- **Profile_Completeness_Score**: An integer in [0, 100] representing how completely a candidate's profile is filled relative to a defined checklist of fields.
- **AI_Copilot**: The conversational interface that resolves user intents by invoking typed internal tools (tool-calling architecture) rather than regex pattern matching.
- **Intent**: A classified category of a user's chat message, one of: `search_jobs`, `analyze_profile`, `explain_match`, `get_recommendations`, or `apply_job`.
- **Tool_Call**: A structured, typed invocation of an internal function by the AI_Copilot in response to a detected Intent.
- **Embedding_Worker**: The BullMQ worker that generates and stores 384-dimension pgvector embeddings for job and candidate profiles.
- **Resume_Pipeline**: The async pipeline (BullMQ) that accepts a PDF or DOCX upload, extracts text, identifies skills, generates an embedding, and stores it.
- **Candidate_Dashboard**: The UI and backing API that surfaces match score trends, profile completeness, recommendation feed, and AI health metrics to the appropriate roles.
- **RBAC**: Role-based access control enforced via JWT; roles relevant here are `job_seeker`, `employer`, and `admin`.
- **CTR**: Click-through rate — ratio of recommendation clicks to recommendation impressions.
- **Zero_Result_Query**: A search query that returns zero results after applying all active filters.

---

## Requirements

### Requirement 1: Hybrid Semantic Search — Job Search

**User Story:** As a job seeker, I want to search for jobs using natural language or skill keywords, so that I receive a ranked list of the most relevant opportunities based on semantic meaning, keyword overlap, and my past behavior.

#### Acceptance Criteria

1. WHEN a job seeker submits a search query, THE Hybrid_Search_Engine SHALL generate a 384-dimension embedding for the query using Transformers.js (all-MiniLM-L6-v2).
2. WHEN computing a result ranking, THE Hybrid_Search_Engine SHALL compute the Hybrid_Score as `ROUND((0.65 × Semantic_Score + 0.25 × Keyword_Score + 0.10 × Behavioral_Score) × 100)`.
3. THE Hybrid_Search_Engine SHALL return results ordered by Hybrid_Score in descending order.
4. THE Hybrid_Search_Engine SHALL accept filter parameters: `jobType`, `location`, `salaryMin`, `salaryMax`, and `experienceLevel`, and SHALL exclude results that do not satisfy all supplied filters before scoring.
5. WHEN a search query is submitted, THE Hybrid_Search_Engine SHALL record a Search_Event containing: `userId` (nullable), `query` text, applied `filters`, `resultCount`, and `createdAt`.
6. WHEN a search returns zero results, THE Hybrid_Search_Engine SHALL record the query as a Zero_Result_Query in the Search_Event and SHALL return a structured response indicating zero results with the original query preserved.
7. THE Hybrid_Search_Engine SHALL only consider jobs where `isActive = true` and `jobEmbedding IS NOT NULL`.
8. FOR ALL valid query embeddings A and B, THE Hybrid_Search_Engine SHALL produce a Semantic_Score such that `sim(A, B) = sim(B, A)` (cosine similarity symmetry).
9. FOR ALL search results, THE Hybrid_Search_Engine SHALL return a Hybrid_Score where `0 ≤ Hybrid_Score ≤ 100`.

---

### Requirement 2: Hybrid Semantic Search — Candidate Search

**User Story:** As an employer, I want to find candidates whose profiles semantically match my job posting, so that I can identify the most relevant talent without relying solely on keyword matching.

#### Acceptance Criteria

1. WHEN an employer requests candidates for a job, THE Hybrid_Search_Engine SHALL use the job's stored `jobEmbedding` (384 dimensions) as the query vector and perform cosine similarity search against all `profileEmbedding` vectors in `job_seeker_profiles`.
2. THE Hybrid_Search_Engine SHALL only consider candidates where `profileEmbedding IS NOT NULL`.
3. WHEN a candidate's `isAnonymous` flag is `true`, THE Hybrid_Search_Engine SHALL return the candidate's skills, match score, and experience level but SHALL omit personally identifiable fields (`name`, `email`, `phone`, `linkedinUrl`, `githubUrl`) from the response.
4. THE Hybrid_Search_Engine SHALL return candidate results ordered by Hybrid_Score descending.
5. WHERE an employer role is authenticated via RBAC, THE Hybrid_Search_Engine SHALL permit candidate search requests.
6. IF a requesting user does not hold the `employer` or `admin` role, THEN THE Hybrid_Search_Engine SHALL return an HTTP 403 response.

---

### Requirement 3: Search Analytics

**User Story:** As an admin, I want visibility into search behavior on the platform, so that I can identify zero-result patterns, monitor query volume, and improve job listing coverage.

#### Acceptance Criteria

1. THE Search_Analytics_Service SHALL persist every search event to the `search_events` table, including `query`, `filters` (JSON), `resultCount`, `userId` (nullable), and `createdAt`.
2. WHEN an admin requests search analytics, THE Search_Analytics_Service SHALL return: total query count, zero-result query count, top 10 queries by frequency, and average result count per query — for a configurable time window.
3. WHERE an admin role is authenticated via RBAC, THE Search_Analytics_Service SHALL permit access to aggregated analytics data.
4. IF a requesting user does not hold the `admin` role, THEN THE Search_Analytics_Service SHALL return an HTTP 403 response.

---

### Requirement 4: Explainable AI Recommendations

**User Story:** As a job seeker, I want every job recommendation to include an explanation of why it was suggested, so that I can understand my match quality and act on the information to improve my profile.

#### Acceptance Criteria

1. THE Recommendation_Engine SHALL attach a Match_Explanation to every recommendation result.
2. WHEN computing a Match_Explanation, THE Recommendation_Engine SHALL populate `matchedSkills` with skills present in both the candidate's profile and the job's required skills.
3. WHEN computing a Match_Explanation, THE Recommendation_Engine SHALL populate `missingSkills` with required job skills absent from the candidate's profile.
4. THE Recommendation_Engine SHALL set `confidence` to `high` WHEN `matchScore ≥ 70` and `matchedSkills` count ≥ 3, to `medium` WHEN `matchScore ≥ 50` and `matchedSkills` count ≥ 1, and to `low` otherwise.
5. THE Recommendation_Engine SHALL set `reasonText` to a human-readable sentence (minimum 10 characters) summarising the primary reason for the recommendation.
6. FOR ALL recommendation results, THE Recommendation_Engine SHALL return a `matchScore` where `0 ≤ matchScore ≤ 100`.
7. WHEN returning recommendations, THE Recommendation_Engine SHALL order results by `matchScore` descending.

---

### Requirement 5: Multi-Layer Recommendation Intelligence

**User Story:** As a job seeker, I want my recommendations to improve over time based on my behavior and the behavior of similar users, so that the platform surfaces increasingly relevant opportunities as I use it.

#### Acceptance Criteria

1. THE Recommendation_Engine SHALL implement three ranking layers applied in sequence: Layer 1 (content-based), Layer 2 (behavioral adjustment), Layer 3 (collaborative boost).
2. WHEN computing Layer 1, THE Recommendation_Engine SHALL derive the initial score from a weighted combination of: `skillMatch` (skills overlap), `titleSimilarity` (embedding distance between user's last applied job titles and the candidate job title), `experienceLevel` alignment, and `educationLevel` alignment.
3. WHEN computing Layer 2, THE Recommendation_Engine SHALL adjust the Layer 1 score upward for job categories where the user has prior `apply` or `save` events, and SHALL adjust downward for categories with `dismiss` or `ignore` events.
4. WHEN a user applies to a job in category C, THE Recommendation_Engine SHALL increase the behavioral weight for category C by a measurable, non-zero delta in the user's behavioral profile.
5. WHEN computing Layer 3, THE Recommendation_Engine SHALL identify users whose behavioral profiles have cosine similarity ≥ 0.7 with the requesting user's profile and SHALL boost scores for jobs those users applied to.
6. THE Recommendation_Engine SHALL cap the final Hybrid_Score at 100 after all three layers are applied.
7. IF the requesting user has no behavioral history, THEN THE Recommendation_Engine SHALL return results using Layer 1 scores only, with no Layer 2 or Layer 3 adjustment.

---

### Requirement 6: Resume Intelligence Pipeline

**User Story:** As a job seeker, I want to upload my resume and receive an AI-generated intelligence report, so that I can understand how my resume maps to my target jobs and what I need to improve.

#### Acceptance Criteria

1. WHEN a job seeker uploads a file, THE Resume_Pipeline SHALL accept files of type `application/pdf` and `application/vnd.openxmlformats-officedocument.wordprocessingml.document` (DOCX).
2. IF the uploaded file exceeds 5 MB, THEN THE Resume_Pipeline SHALL reject the upload and return an error message specifying the size limit.
3. IF the uploaded file is not a PDF or DOCX, THEN THE Resume_Pipeline SHALL reject the upload and return an error message specifying accepted formats.
4. WHEN a valid resume is uploaded, THE Resume_Pipeline SHALL extract text content, identify skills by matching against the platform's `skills` table, generate a 384-dimension embedding using Transformers.js, and store the embedding in `job_seeker_profiles.profileEmbedding`.
5. WHEN resume processing completes, THE Resume_Pipeline SHALL produce a Resume_Intelligence_Report containing: detected skills (list), missing skills vs. the candidate's target job type (list), match score (integer 0–100), and at least one career suggestion string.
6. THE Resume_Pipeline SHALL process uploads asynchronously via BullMQ and SHALL return a job ID immediately so the client can poll for completion.
7. IF resume text extraction fails, THEN THE Resume_Pipeline SHALL record the failure reason and SHALL set the resume processing status to `failed` without overwriting any previously stored `profileEmbedding`.
8. THE Resume_Pipeline SHALL be accessible only to authenticated users with the `job_seeker` role.

---

### Requirement 7: Skill Gap Analysis Correctness

**User Story:** As a job seeker, I want an accurate skill gap analysis when comparing my profile to a specific job, so that I know exactly which skills I have, which are partially matched, and which I need to learn.

#### Acceptance Criteria

1. WHEN THE Skill_Gap_Analyzer computes a Skill_Gap_Result for a job with N required skills, the union of `matched`, `partial`, and `missing` skill sets SHALL equal the complete set of N required skills.
2. THE Skill_Gap_Analyzer SHALL classify a skill as `matched` WHEN the candidate's profile contains a skill with a case-insensitive exact name match.
3. THE Skill_Gap_Analyzer SHALL classify a skill as `partial` WHEN no exact match exists but the candidate's skill name contains the required skill name as a substring, or vice versa (case-insensitive).
4. THE Skill_Gap_Analyzer SHALL classify a skill as `missing` WHEN neither exact nor partial match criteria are met.
5. FOR ALL inputs, THE Skill_Gap_Analyzer SHALL return `matched`, `partial`, and `missing` as pairwise disjoint sets (no skill may appear in more than one set).
6. THE Skill_Gap_Analyzer SHALL return a `matchScore` integer where `0 ≤ matchScore ≤ 100`.
7. WHEN both a `profileEmbedding` and `jobEmbedding` are available, THE Skill_Gap_Analyzer SHALL derive the `matchScore` from cosine similarity converted to the [0, 100] range; otherwise it SHALL derive the `matchScore` from the ratio `matched.length / requiredSkills.length × 100`.

---

### Requirement 8: Candidate Dashboard Intelligence

**User Story:** As a job seeker, I want a dashboard that gives me a clear view of my profile health, match trends, and AI-driven recommendations, so that I can take concrete actions to improve my job search outcomes.

#### Acceptance Criteria

1. THE Candidate_Dashboard SHALL display a Profile_Completeness_Score as an integer in [0, 100] computed from a defined checklist: bio, location, phone, at least 1 skill, at least 1 work experience entry, at least 1 education entry, resumeUrl, experienceLevel, and jobType.
2. WHEN the Profile_Completeness_Score is below 100, THE Candidate_Dashboard SHALL display at least one actionable tip identifying a specific missing or incomplete field.
3. THE Candidate_Dashboard SHALL display match score trends as a time-ordered series of (date, avgMatchScore) data points derived from the user's recommendation events over the past 30 days.
4. THE Candidate_Dashboard SHALL display a recommendation feed showing the top 10 recommended jobs, each with its full Match_Explanation (matchScore, matchedSkills, missingSkills, confidence, reasonText).
5. IF the requesting user does not hold the `job_seeker` role, THEN THE Candidate_Dashboard API SHALL return an HTTP 403 response.

---

### Requirement 9: AI Health Metrics (Admin)

**User Story:** As an admin, I want to see real-time AI operational metrics, so that I can monitor system health, detect anomalies, and ensure the embedding pipeline is functioning correctly.

#### Acceptance Criteria

1. THE AI_Metrics_Service SHALL expose an admin-only endpoint that returns the following metrics for a configurable time window (default: last 24 hours): `embeddingsGeneratedCount` (integer), `searchRequestCount` (integer), `averageMatchScore` (float, rounded to 2 decimal places), `recommendationCTR` (float, rounded to 4 decimal places), and `queueHealth` (object with queue name, pending count, and failed count per BullMQ queue).
2. WHEN computing `recommendationCTR`, THE AI_Metrics_Service SHALL use the formula `clickEvents / MAX(impressionEvents, 1)`.
3. WHERE an admin role is authenticated via RBAC, THE AI_Metrics_Service SHALL permit access to AI health metrics.
4. IF a requesting user does not hold the `admin` role, THEN THE AI_Metrics_Service SHALL return an HTTP 403 response.
5. THE AI_Metrics_Service SHALL return metrics within 2 seconds for time windows up to 7 days.

---

### Requirement 10: AI Copilot — Intent Detection

**User Story:** As a job seeker, I want to interact with the AI Copilot using natural language queries like "Find React jobs in Addis above 20,000 ETB", so that the assistant understands my intent, extracts structured parameters, and returns relevant results directly in the chat.

#### Acceptance Criteria

1. THE AI_Copilot SHALL classify each user message into exactly one Intent: `search_jobs`, `analyze_profile`, `explain_match`, `get_recommendations`, or `apply_job`, or SHALL return an `unrecognized` fallback when no intent is matched with sufficient confidence.
2. WHEN the detected Intent is `search_jobs`, THE AI_Copilot SHALL extract entities from the message including: job title/role keywords, location, salary threshold (in ETB), and job type, and SHALL invoke the Hybrid_Search_Engine with these parameters as structured filters.
3. WHEN the detected Intent is `analyze_profile`, THE AI_Copilot SHALL invoke the Skill_Gap_Analyzer for the authenticated user's current profile and SHALL return the Skill_Gap_Result in a human-readable format.
4. WHEN the detected Intent is `explain_match`, THE AI_Copilot SHALL retrieve the Match_Explanation for the specified job-candidate pair and SHALL present matchedSkills, missingSkills, confidence, and reasonText in conversational language.
5. WHEN the detected Intent is `get_recommendations`, THE AI_Copilot SHALL invoke the Recommendation_Engine for the authenticated user and SHALL return the top 5 results with their Match_Explanations.
6. WHEN the detected Intent is `apply_job`, THE AI_Copilot SHALL identify the target job, present the job title and employer for confirmation, and SHALL NOT submit the application until the user confirms.
7. THE AI_Copilot SHALL operate without an external LLM API key by executing intent detection and entity extraction through a deterministic internal rule-based or lightweight ML system.
8. WHERE a Gemini or OpenAI API key is configured in the environment, THE AI_Copilot SHALL delegate intent resolution to the external LLM while maintaining the same Tool_Call contract for subsequent internal execution.
9. THE AI_Copilot SHALL respond in the same language as the user's message (English or Amharic).

---

### Requirement 11: AI Copilot — Tool-Calling Architecture

**User Story:** As a platform engineer, I want the AI Copilot to use a typed tool-calling architecture instead of regex patterns, so that intent handling is extensible, testable, and maintainable as new capabilities are added.

#### Acceptance Criteria

1. THE AI_Copilot SHALL define each capability as a named Tool with a typed input schema and a typed output schema; no tool's logic SHALL be embedded directly in pattern-matching conditionals.
2. THE AI_Copilot SHALL maintain a Tool_Registry that maps Intent values to their corresponding Tool implementations.
3. WHEN a Tool_Call is executed, THE AI_Copilot SHALL validate the extracted parameters against the Tool's input schema before dispatching to the underlying service.
4. IF a Tool_Call parameter fails schema validation, THEN THE AI_Copilot SHALL return a conversational error message describing the missing or invalid parameter without throwing an unhandled exception.
5. THE AI_Copilot SHALL support addition of new Tools by registering them in the Tool_Registry without modifying existing Tool implementations (open/closed principle).
6. THE AI_Copilot SHALL return a structured API response of the form `{ reply: string, intent: Intent, toolCalled: string | null, source: 'gemini' | 'openai' | 'internal' }`.

---

### Requirement 12: Embedding Pipeline Integrity

**User Story:** As a platform engineer, I want embeddings to be generated and stored reliably for all jobs and profiles, so that semantic search and recommendations always have fresh, valid vector data to operate on.

#### Acceptance Criteria

1. WHEN a job is created or its description or required skills are updated, THE Embedding_Worker SHALL enqueue an embedding generation task via BullMQ within 1 second of the database write.
2. WHEN a candidate's profile skills, bio, or work experience are updated, THE Embedding_Worker SHALL enqueue a profile embedding regeneration task via BullMQ within 1 second of the database write.
3. THE Embedding_Worker SHALL generate embeddings using Transformers.js (all-MiniLM-L6-v2) and SHALL store the resulting 384-dimension vector in the corresponding `jobEmbedding` or `profileEmbedding` pgvector column.
4. IF an embedding generation task fails, THEN THE Embedding_Worker SHALL retry the task up to 3 times with exponential backoff before marking the task as `failed`.
5. THE Embedding_Worker SHALL not overwrite an existing valid embedding if the regeneration task fails.
6. FOR ALL embeddings generated by THE Embedding_Worker, the stored vector SHALL have exactly 384 dimensions.

---

### Requirement 13: Security and Access Control

**User Story:** As a platform owner, I want all AI and search endpoints to be protected by JWT authentication and RBAC, so that users can only access data and actions appropriate for their role.

#### Acceptance Criteria

1. THE system SHALL require a valid JWT access token for all AI, search, recommendation, resume upload, dashboard, and metrics endpoints.
2. IF a request is made without a valid JWT, THEN THE system SHALL return an HTTP 401 response.
3. IF a request is made with a valid JWT but an insufficient role, THEN THE system SHALL return an HTTP 403 response.
4. THE system SHALL enforce the following role permissions:
   - `job_seeker`: access own recommendations, own skill gap, own dashboard, own resume upload, and AI Copilot.
   - `employer`: access candidate search and own job analytics.
   - `admin`: access all of the above plus AI health metrics and search analytics.
5. THE system SHALL not expose another user's Match_Explanation, profile embedding, or behavioral data in any API response.

---

## Correctness Properties for Property-Based Testing

The following properties SHALL be validated by property-based tests using **fast-check**:

| ID | Property | System Under Test |
|----|----------|-------------------|
| P1 | `sim(A, B) == sim(B, A)` for all 384-dim vectors A, B | `cosineSimilarity` in `lib/matching/similarity.ts` |
| P2 | `0 ≤ Hybrid_Score ≤ 100` for all valid component scores | `Hybrid_Search_Engine` scoring formula |
| P3 | `(0.65 + 0.25 + 0.10) == 1.0` — weights sum to 1.0 | Hybrid formula constant validation |
| P4 | `matched ∪ partial ∪ missing == requiredSkills` and the three sets are pairwise disjoint | `Skill_Gap_Analyzer` |
| P5 | After a user applies to job J in category C, the behavioral weight for category C is strictly greater than before the apply event | `BehavioralLearningService.trackRecommendationEvent` + `getUserBehavioralProfile` |
| P6 | `0 ≤ matchScore ≤ 100` for all `Match_Explanation` objects | `Recommendation_Engine` |
| P7 | `Profile_Completeness_Score ∈ [0, 100]` for any combination of filled/empty profile fields | Profile completeness computation |
