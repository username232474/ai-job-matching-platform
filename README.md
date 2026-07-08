# AI-Powered Job Matching Platform

Enterprise-grade recruitment infrastructure built as an internship capstone: semantic matching, explainable recommendations, hybrid search, and operational monitoring.

## Highlights (graduation demo)

| Capability | What to show |
|------------|----------------|
| **Hybrid AI search** | Log in as job seeker → Jobs → toggle **AI semantic search** → search e.g. "full stack developer" |
| **Match insights** | Open any job → **AI match insights** (score, matched/missing skills, tips) |
| **Recommendations** | Dashboard → personalized list with match % and reasons |
| **Applications** | Apply from job detail → track in Applications |
| **Employer pipeline** | Employer account → post jobs → review applicants |
| **Ops dashboard** | Admin account → `/admin` worker & queue health |

## Tech stack

- **Frontend:** Next.js 16, React 19, TypeScript, Material UI, Tailwind, Framer Motion, Redux Toolkit
- **Backend:** Next.js API routes, Drizzle ORM, PostgreSQL 15 + **pgvector**
- **AI:** Transformers.js (`all-MiniLM-L6-v2`), hybrid ranking (65% semantic / 25% keyword / 10% behavioral)
- **Async:** Redis, BullMQ (embedding & AI workers)
- **Auth:** JWT, HTTP-only cookies, RBAC

## Quick start

```powershell
copy .env.local.example .env.local
# Add DATABASE_URL from https://console.neon.tech

npm install
npm run env:check    # adds JWT_SECRET if missing
npm run db:push
npm run setup:demo   # pgvector + demo users + jobs + AI embeddings
npm run dev
```

**Demo logins** (password `Demo123!`): `candidate@demo.com` · `employer@demo.com` · `admin@demo.com`

Full guide: [docs/SETUP_AND_DEPLOY.md](docs/SETUP_AND_DEPLOY.md)

Open [http://localhost:3000](http://localhost:3000).

### Demo accounts (after seed)

Configure in your seed or register via UI:

- **Job seeker:** complete profile + skills + resume for best AI results
- **Employer:** post jobs with skill tags
- **Admin:** role `admin` for `/admin` and `/search-analytics`

## Project structure

```
app/              # Pages & API routes
components/       # UI (jobs, matching, applications, layout)
lib/
  ai/             # Recommendations, skill gap, career intelligence
  search/         # Semantic search, ranking, behavioral signals
  matching/       # Embeddings, pgvector, similarity
  queues/         # BullMQ workers
  monitoring/     # Worker & queue health
docs/             # API docs, demo script, validation report
```

## Running Background Workers

Background workers process AI embeddings, send notifications, and update recommendations. They must run as a **separate process** alongside the Next.js app.

### Development
```bash
npm run workers
# or with auto-reload:
npx tsx watch src/backend/lib/workers/start-workers.ts
```

### Production (Railway / Render / VPS)
Deploy workers as a separate service pointing to the same DATABASE_URL and REDIS_URL:
```bash
npm run workers
```

Or use PM2:
```bash
pm2 start npm --name "ai-job-workers" -- run workers
```

### Required Environment Variables for Workers
- `DATABASE_URL` — Neon PostgreSQL connection string
- `REDIS_URL` — Upstash Redis URL (optional; workers degrade gracefully without it)
- `JWT_SECRET` — same value as the Next.js app

### Worker Health
Check worker status at: `GET /api/admin/workers/health` (admin auth required)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run workers` | Start all background workers |
| `npm test` | Vitest unit & integration tests |
| `npm run db:seed` | Seed sample jobs |

## Documentation

- [Internship demonstration script](docs/INTERNSHIP_DEMONSTRATION.md)
- [API documentation](docs/API_DOCUMENTATION.md)
- [Technical documentation](docs/TECHNICAL_DOCUMENTATION.md)

## Team ownership

- **AYinadis** — Candidate intelligence, semantic search, embeddings, queues, search analytics
- **Abebech** — Employer intelligence, hiring analytics, recommendations UI, explainability dashboards

## License

Academic / internship project — internal use.

## Running Background Workers

Background workers handle AI embeddings, notifications, recommendations, behavioral learning, resume parsing, and fraud detection. They run as a **separate process** alongside Next.js.

### Development
```bash
npm run workers
```

### Production (Railway / Render / VPS)
```bash
npm run workers
# or with PM2:
pm2 start npm --name "ai-job-workers" -- run workers
```

### Required env vars for workers
- `DATABASE_URL` — Neon PostgreSQL connection string
- `REDIS_URL` — Upstash Redis (optional; degrades gracefully)
- `JWT_SECRET` — same value as the Next.js app

### Worker health check
- Public: `GET /api/health/workers`
- Admin: `GET /api/admin/workers/health`

See [docs/WORKER_DEPLOYMENT.md](docs/WORKER_DEPLOYMENT.md) for full deployment guide.
