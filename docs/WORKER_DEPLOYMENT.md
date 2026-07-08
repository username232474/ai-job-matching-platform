# Worker Deployment Guide

Background workers must run as a separate process from the Next.js app. They connect to the same PostgreSQL and Redis instances.

## Workers included

| Worker | Queue | Purpose |
|--------|-------|---------|
| EmbeddingWorker | `embedding_generation` | Generates AI vector embeddings for profiles and jobs |
| ResumeParsingWorker | `resume_parsing` | Parses uploaded PDF resumes and extracts skills |
| RecommendationWorker | `recommendation_update` | Recomputes personalized job recommendations |
| BehavioralLearningWorker | `behavioral_learning` | Updates ranking models from user interactions |
| NotificationWorker | `notifications` | Sends in-app and email notifications |
| FraudDetectionWorker | `fraud_detection` | Detects duplicate resumes, bot activity, suspicious employers |

## Running locally

```bash
npm run workers
```

## Required environment variables

```env
DATABASE_URL=postgresql://...        # Neon PostgreSQL
REDIS_URL=https://...                # Upstash Redis (optional — workers degrade gracefully)
JWT_SECRET=your-secret-key
```

## Production deployment

### Railway / Render (recommended)

1. Create a second service in your project pointing to the same repo
2. Set the start command to: `npm run workers`
3. Set the same environment variables as your Next.js service
4. Deploy

### PM2 (VPS)

```bash
pm2 start npm --name "ai-job-workers" -- run workers
pm2 save
pm2 startup
```

### Docker

```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY . .
RUN npm ci --omit=dev
CMD ["npm", "run", "workers"]
```

## Health monitoring

### Public endpoint (for load balancers / uptime checks)
```
GET /api/health/workers
```
Returns `{ status: "ok", workers: [...], timestamp: "..." }`

### Admin endpoint (detailed, requires admin auth)
```
GET /api/admin/workers/health
```
Returns worker list with status, job counts, last activity, and summary.

## Graceful shutdown

Workers handle `SIGTERM` and `SIGINT` and close all BullMQ connections before exiting. Kubernetes / Railway will send `SIGTERM` before force-killing — no job loss.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---------|-------------|-----|
| Embeddings not generating | Workers not running | Run `npm run workers` |
| Notifications not sent | Redis not configured | Set `REDIS_URL` env var |
| `/api/admin/workers/health` shows empty | Workers haven't started yet | Start workers and wait 5s |
| Worker exits immediately | Missing env vars | Check `DATABASE_URL` is set |
