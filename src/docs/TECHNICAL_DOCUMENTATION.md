# AI Job Matching Platform - Technical Documentation

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [Technology Stack](#technology-stack)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [AI Systems](#ai-systems)
6. [Security](#security)
7. [Deployment](#deployment)
8. [Monitoring](#monitoring)
9. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

### System Architecture
```
┌─────────────────────────────────────────────────────────────┐
│                         Frontend                             │
│  Next.js 16 + React 18 + Material UI + Framer Motion       │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                      API Layer                              │
│  Next.js API Routes + Middleware + Validation              │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                   Business Services                          │
│  Search Service | Matching Service | Auth Service         │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    AI Queue Layer                           │
│  BullMQ + Redis | Embedding Queue | Recommendation Queue   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│                    AI Workers                               │
│  Embedding Generator | Recommendation Engine | Analytics   │
└──────────────────────┬──────────────────────────────────────┘
                       │
                       ▼
┌─────────────────────────────────────────────────────────────┐
│              PostgreSQL + pgvector + Redis                  │
└─────────────────────────────────────────────────────────────┘
```

### Key Design Patterns
- **Service Layer Pattern**: Business logic separated from API routes
- **Repository Pattern**: Database access abstraction
- **Queue Pattern**: Async processing for AI operations
- **Cache-Aside Pattern**: Redis caching for frequently accessed data
- **Observer Pattern**: Event-driven architecture for notifications

---

## Technology Stack

### Frontend
- **Framework**: Next.js 16 (App Router)
- **UI Library**: Material UI v9
- **Styling**: Tailwind CSS v4
- **Animations**: Framer Motion
- **State Management**: Redux Toolkit + RTK Query
- **Forms**: React Hook Form + Zod validation

### Backend
- **Runtime**: Node.js
- **API**: Next.js API Routes
- **Database**: Neon PostgreSQL 15 + pgvector
- **ORM**: Drizzle ORM
- **Queue**: BullMQ + Redis
- **Storage**: AWS S3 / Cloudflare R2

### AI/ML
- **Embeddings**: Transformers.js (Xenova/all-MiniLM-L6-v2)
- **Vector Database**: pgvector (PostgreSQL extension)
- **Similarity**: Cosine similarity
- **Recommendations**: Content-based + Collaborative filtering

### Security
- **Authentication**: JWT access tokens + refresh tokens
- **Password Hashing**: bcryptjs
- **Rate Limiting**: Upstash Redis
- **Security Headers**: Helmet
- **Validation**: Zod

### Monitoring & Observability
- **Logging**: Pino (structured logging)
- **Error Tracking**: Sentry (integration ready)
- **Analytics**: PostHog (integration ready)
- **Performance**: OpenTelemetry (integration ready)

---

## Database Schema

### Core Tables

#### users
```sql
- id (text, primary key)
- email (text, unique, not null)
- password_hash (text, not null)
- name (text, not null)
- role (text, not null) -- 'candidate' | 'employer' | 'admin'
- is_active (boolean, default true)
- created_at (timestamp, default now())
- updated_at (timestamp, default now())
```

#### jobs
```sql
- id (text, primary key)
- employer_id (text, references users.id)
- title (text, not null)
- description (text, not null)
- location (text)
- salary_min (integer)
- salary_max (integer)
- job_type (text) -- 'full-time' | 'part-time' | 'contract' | 'remote'
- experience_level (text) -- 'entry' | 'junior' | 'mid-level' | 'senior' | 'lead'
- is_active (boolean, default true)
- job_embedding (vector(384)) -- AI embedding
- created_at (timestamp, default now())
- updated_at (timestamp, default now())
```

#### job_seeker_profiles
```sql
- id (text, primary key)
- user_id (text, references users.id)
- bio (text)
- location (text)
- phone (text)
- website (text)
- github_url (text)
- linkedin_url (text)
- salary_min (integer)
- salary_max (integer)
- job_type (text)
- work_mode (text) -- 'remote' | 'hybrid' | 'on-site'
- experience_level (text)
- is_anonymous (boolean, default false)
- resume_url (text)
- profile_embedding (vector(384)) -- AI embedding
- profile_complete (integer, default 0) -- 0-100
- created_at (timestamp, default now())
- updated_at (timestamp, default now())
```

#### applications
```sql
- id (text, primary key)
- job_id (text, references jobs.id)
- job_seeker_id (text, references users.id)
- status (text) -- 'pending' | 'reviewed' | 'interview' | 'accepted' | 'rejected'
- cover_letter (text)
- applied_at (timestamp, default now())
- updated_at (timestamp, default now())
```

#### skills
```sql
- id (text, primary key)
- name (text, unique, not null)
- category (text)
- created_at (timestamp, default now())
```

#### job_seeker_skills
```sql
- id (text, primary key)
- job_seeker_id (text, references job_seeker_profiles.id)
- skill_id (text, references skills.id)
- proficiency (text) -- 'beginner' | 'intermediate' | 'advanced' | 'expert'
- years_of_experience (integer)
- created_at (timestamp, default now())
```

#### job_skills
```sql
- id (text, primary key)
- job_id (text, references jobs.id)
- skill_id (text, references skills.id)
- importance (text) -- 'required' | 'preferred' | 'nice-to-have'
- created_at (timestamp, default now())
```

---

## API Endpoints

### Authentication
- `POST /api/login` - User login
- `POST /api/register` - User registration
- `POST /api/logout` - User logout
- `POST /api/auth/refresh` - Refresh JWT token
- `POST /api/auth/forgot-password` - Request password reset
- `POST /api/auth/reset-password` - Reset password
- `POST /api/auth/verify-email` - Verify email

### Jobs
- `GET /api/jobs` - Get all jobs (with filtering)
- `POST /api/jobs` - Create job (employer only)
- `GET /api/jobs/[id]` - Get specific job
- `PUT /api/jobs/[id]` - Update job (employer only)
- `DELETE /api/jobs/[id]` - Delete job (employer only)
- `GET /api/jobs/my` - Get employer's jobs

### Search
- `GET /api/search/semantic` - Semantic search
- `GET /api/search/autocomplete` - Autocomplete suggestions
- `GET /api/search/analytics` - Search analytics

### Recommendations
- `GET /api/recommendations` - Get personalized recommendations
- `GET /api/recommendations/jobs` - Job recommendations
- `POST /api/matching/score` - Calculate match score
- `POST /api/matching/skill-gap` - Analyze skill gap

### Applications
- `POST /api/applications` - Submit application
- `GET /api/applications` - Get user's applications
- `PUT /api/applications/[id]` - Update application status (employer)
- `DELETE /api/applications/[id]` - Withdraw application

### Profile
- `GET /api/profile` - Get user profile
- `PUT /api/profile` - Update user profile
- `POST /api/resume/upload` - Upload resume

### Saved Jobs
- `POST /api/saved-jobs` - Save job
- `GET /api/saved-jobs` - Get saved jobs
- `DELETE /api/saved-jobs/[id]` - Remove saved job

---

## AI Systems

### Embedding Generation
```typescript
// Model: Xenova/all-MiniLM-L6-v2
// Dimensions: 384
// Type: Sentence embeddings

const embedding = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
const vector = await embedding(text, { pooling: 'mean', normalize: true });
```

### Semantic Search
```typescript
// Cosine similarity search with pgvector
const results = await sql`
  SELECT id, title, description,
    1 - (embedding <=> ${queryEmbedding}::vector) as similarity
  FROM jobs
  WHERE 1 - (embedding <=> ${queryEmbedding}::vector) > 0.7
  ORDER BY embedding <=> ${queryEmbedding}::vector
  LIMIT 10
`;
```

### Recommendation Algorithm
```typescript
// Hybrid scoring: 65% semantic + 25% keyword + 10% behavioral
const finalScore = 
  (0.65 * semanticSimilarity) +
  (0.25 * keywordMatch) +
  (0.10 * behavioralSignals);
```

### Skill Gap Analysis
```typescript
// Identify missing skills and provide learning recommendations
const missingSkills = jobSkills.filter(skill => !userSkills.includes(skill));
const learningResources = generateLearningRecommendations(missingSkills);
```

---

## Security

### Authentication Flow
1. User submits credentials
2. Server validates against database
3. Server generates JWT access token (15min expiry)
4. Server generates refresh token (7 days expiry)
5. Tokens stored in HTTP-only cookies
6. Client includes access token in Authorization header

### Rate Limiting
- Auth endpoints: 10 requests/minute
- API endpoints: 100 requests/minute
- Search endpoints: 30 requests/minute
- Upload endpoints: 5 requests/minute

### Data Protection
- Passwords hashed with bcrypt (10 rounds)
- S3 bucket with IAM roles
- Database encryption at rest (Neon)
- HTTPS only in production
- Environment variables for secrets

---

## Deployment

### Vercel Deployment
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variables
vercel env add DATABASE_URL production
vercel env add JWT_SECRET production
vercel env add REDIS_URL production
```

### Environment Variables
See `env.production.example` for required variables.

### Database Migrations
```bash
# Push schema changes
npm run db:push

# Run seed data
npm run db:seed
```

### Backup Strategy
```bash
# Manual backup
node scripts/backup-database.mjs

# Restore from backup
node scripts/restore-database.mjs ./backups/timestamp/backup.json
```

---

## Monitoring

### Health Checks
- `GET /api/health` - Basic health check
- `GET /api/admin/monitoring` - System metrics (admin only)

### Metrics Tracked
- API response times
- Queue processing times
- Embedding generation times
- Database query times
- Error rates
- User engagement metrics

### Logging
```typescript
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  transport: {
    target: 'pino-pretty',
    options: { colorize: true }
  }
});
```

---

## Troubleshooting

### Common Issues

#### Database Connection Error
```
Error: Connection refused
```
**Solution**: Check DATABASE_URL environment variable and Neon database status

#### Redis Connection Error
```
Error: Redis connection failed
```
**Solution**: Verify REDIS_URL and Redis instance status

#### Embedding Generation Timeout
```
Error: Embedding generation timeout
```
**Solution**: Check Transformers.js model loading and increase timeout

#### Rate Limit Exceeded
```
Error: 429 Too Many Requests
```
**Solution**: Wait for rate limit to reset or increase limits in Upstash

### Performance Issues

#### Slow Search Queries
- Check pgvector index status
- Verify Redis caching is working
- Review query execution plan

#### High Memory Usage
- Check embedding batch size
- Monitor Redis memory usage
- Review Node.js heap size

---

## Support

For technical support, contact:
- **Development Team**: dev@ai-job-match.com
- **Documentation**: docs.ai-job-match.com
- **Status Page**: status.ai-job-match.com
