# Environment setup & deployment (Neon + Vercel)

Step-by-step guide for local graduation demo and production deployment.

---

## Part 1 — Local `.env.local` (5 minutes)

### 1. Create the file

```powershell
cd "d:\Academics\entern 2026\ai-job-matching-platform"
copy .env.local.example .env.local
```

### 2. Get `DATABASE_URL` from Neon

1. Go to [https://console.neon.tech](https://console.neon.tech) and sign in.
2. Create a project (e.g. `ai-job-match`).
3. Open **Dashboard → Connection details**.
4. Copy the **PostgreSQL** connection string (includes `?sslmode=require`).
5. Paste into `.env.local`:

```env
DATABASE_URL=postgresql://neondb_owner:xxxx@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require
```

### 3. Set `JWT_SECRET`

**Option A — automatic (recommended)**

```powershell
npm run env:check
```

This adds a random `JWT_SECRET` if missing.

**Option B — manual**

Generate any long random string (32+ characters) and add:

```env
JWT_SECRET=your-long-random-secret-here-minimum-32-chars
```

### 4. Verify

```powershell
npm run env:check
```

You should see `DATABASE_URL ✓` and `JWT_SECRET ✓`.

### Optional variables

| Variable | Purpose |
|----------|---------|
| `UPSTASH_REDIS_REST_URL` / `TOKEN` | Removes rate-limit warnings; free at [upstash.com](https://console.upstash.com) |
| `REDIS_URL` | BullMQ workers (optional for demo) |
| `USE_TRANSFORMERS=true` | Real MiniLM embeddings (slow on Windows; default `false` uses fast deterministic vectors) |
| `AWS_*` | Resume upload to S3 (optional) |

---

## Part 2 — Database schema & demo data

```powershell
npm install
npm run db:push
npm run setup:demo
```

`setup:demo` does all of this in one command:

- Enables **pgvector** (`CREATE EXTENSION vector`)
- Creates demo users with verified email
- Seeds jobs with skills
- Adds candidate skills + resume JSON
- Stores **profile & job embeddings** for AI search

### Demo logins

| Role | Email | Password |
|------|-------|----------|
| Job seeker | `candidate@demo.com` | `Demo123!` |
| Employer | `employer@demo.com` | `Demo123!` |
| Admin | `admin@demo.com` | `Demo123!` |

### Run the app

```powershell
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Part 3 — Deploy to Vercel + Neon

### Why deploy?

- Committee can open a **live URL** (no localhost)
- Same Neon database works for local and production

### Step 1 — Push code to GitHub

```powershell
git add .
git commit -m "Prepare for deployment"
git push origin main
```

### Step 2 — Neon production database

Use the same Neon project or create a **production** branch in Neon:

1. Neon → your project → **Branches** → `main` (or create `production`)
2. Copy connection string

### Step 3 — Vercel project

1. Go to [https://vercel.com](https://vercel.com) → **Add New Project**
2. Import your GitHub repository
3. Framework: **Next.js** (auto-detected)
4. **Environment variables** — add at least:

| Name | Value |
|------|--------|
| `DATABASE_URL` | Neon connection string |
| `JWT_SECRET` | Same as local or new random 32+ char secret |
| `NEXT_PUBLIC_APP_URL` | `https://your-app.vercel.app` (update after first deploy) |

5. Click **Deploy**

### Step 4 — After first deploy

1. Copy your Vercel URL (e.g. `https://ai-job-matching-platform.vercel.app`)
2. Vercel → Project → **Settings → Environment Variables**
3. Set `NEXT_PUBLIC_APP_URL` to that URL → **Redeploy**

### Step 5 — Seed production database

From your machine (uses production `DATABASE_URL`):

```powershell
# Temporarily point to production Neon URL in .env.local, OR:
$env:DATABASE_URL="postgresql://...production..."
npm run setup:demo
```

Or use Neon SQL editor to run `CREATE EXTENSION IF NOT EXISTS vector;` then run `setup:demo` locally with production URL.

### Step 6 — Enable pgvector on Neon

Neon supports pgvector on all plans. `setup:demo` runs:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

You can also run this in **Neon → SQL Editor** if needed.

---

## Troubleshooting

### “Unauthorized” on semantic search

- You must be **logged in** as a job seeker.
- Semantic search API requires authentication.

### Empty AI recommendations

```powershell
npm run setup:demo
```

Ensure candidate has skills and `profileEmbedding` is set (script does this).

### Upstash Redis warnings in terminal

Harmless for demo. Add Upstash REST URL/token to `.env.local`, or ignore (rate limiting fails open).

### pgvector error

```powershell
npm run db:pgvector
```

### Login fails after setup

- Password is exactly: `Demo123!`
- Restart dev server after changing `.env.local`

---

## Quick command reference

```powershell
npm run env:check      # Validate / fix .env.local
npm run db:push        # Apply Drizzle schema to Neon
npm run db:pgvector    # Enable vector extension only
npm run setup:demo     # Full demo setup (users + jobs + embeddings)
npm run dev            # Start locally
npm run build          # Production build test
```
