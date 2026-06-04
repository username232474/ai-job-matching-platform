# Source Structure

This project uses a clear backend/frontend/shared separation inside `src/`.
Next.js `app/` directory stays at root (required by the framework for routing).

## Folder Map

```
src/
├── backend/          ← SERVER-ONLY code (DB, AI, queues, workers, middleware)
│   └── lib/
│       ├── auth/         get-user.ts, tokens.ts
│       ├── db/           index.ts, ids.ts
│       ├── jobs/         service.ts, serialize.ts, employer.ts, my-jobs.ts
│       ├── matching/     embeddings.ts, similarity.ts, skill-gap.ts
│       ├── queues/       index.ts, redis.ts, embedding-queue.ts
│       └── middleware/   security.ts, rate-limit.ts
│
├── frontend/         ← CLIENT-ONLY code (React, MUI, Redux, fetch helpers)
│   └── lib/
│       ├── api/          fetch helpers that call /api/* routes
│       ├── store/        Redux store, slices
│       ├── theme/        MUI brand tokens
│       └── mock/         fallback mock data
│
└── shared/           ← USED BY BOTH (pure TypeScript, no DB or React)
    ├── types/        jobs.ts — all shared TypeScript interfaces
    └── career/       roadmap.ts — pure career data logic
```

## Import Aliases (tsconfig.json)

| Alias          | Points to           | Used by          |
|----------------|---------------------|------------------|
| `@backend/*`   | `src/backend/*`     | API routes only  |
| `@frontend/*`  | `src/frontend/*`    | Pages/components |
| `@shared/*`    | `src/shared/*`      | Both             |
| `@/*`          | `./*`               | Legacy (kept)    |

## Rules

- **Never** import `@backend/*` from a page or component
- **Never** import `@frontend/*` from `app/api/` routes  
- **Shared** must have zero DB or React imports
- `app/api/` routes delegate to `@backend/lib/` for all business logic
- `app/(pages)` + `components/` use `@frontend/lib/` for state and fetch helpers

## Error Attribution

| Where the error appears  | Likely cause         |
|--------------------------|----------------------|
| `src/backend/`           | Backend / DB bug     |
| `src/frontend/`          | Frontend / UI bug    |
| `src/shared/`            | Shared type/logic bug|
| `app/api/`               | API route bug        |
| `app/(pages)/`           | Page/routing bug     |
| `components/`            | Component bug        |
