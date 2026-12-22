# StarClinch Notification System — Frontend

Next.js app for the StarClinch notification assignment. It has two parts:

- **Website:** users log in, log out, place orders and subscribe to browser push. These actions are the triggers.
- **Admin panel:** one table where rows are triggers and columns are WhatsApp, Email and Web Push. From each cell the admin can create, edit, test send and switch the template on or off.

> Status: **basic setup** (FE-01 done). Feature workflows are in progress; the plan lives in
> `docs/frontend/` of the assignment workspace.

| | |
|---|---|
| Stack | Next.js 16 (App Router, Cache Components, React Compiler), TypeScript, Tailwind CSS 4, TanStack Query, Zod |
| Hosting | Vercel |
| Backend | Django API on Render (`backend_assignment` repo) |
| CI/CD | GitHub Actions → lint, typecheck, build → Vercel CLI deploy (preview on PR, production on `main`) |

## Local setup

```bash
npm install
cp .env.example .env.local      # point NEXT_PUBLIC_API_URL at the Django API
npm run dev                     # http://localhost:3000
```

The landing page shows a badge confirming the API is reachable (`API online · version …`).

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm run build` | Production build |

## Environment variables

Only public values. They are inlined at build time, so redeploy after changing them.

| Variable | Example |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `https://<backend>.onrender.com/api` |
| `NEXT_PUBLIC_ONESIGNAL_APP_ID` | OneSignal app whose Site URL is this deployment's origin |
| `NEXT_PUBLIC_SITE_NAME` | `StarClinch Demo` |

## Project layout

```
src/app/                 routes (App Router), providers.tsx (React Query + toasts)
src/components/site/     public-site components
src/lib/                 env.ts (validated config), api.ts (API client), types.ts (API contract), channels.ts
public/OneSignalSDKWorker.js   OneSignal service worker (must stay at the site root)
```

## Deployment (Vercel) and CI/CD

The pipeline is in `.github/workflows/ci-cd.yml`:

1. **Every push and PR:** `npm ci`, lint, typecheck and build.
2. **PR from this repo:** builds and deploys a **preview** with the Vercel CLI and comments the URL on the PR.
3. **Push to `main`:** builds and deploys to **production**, then smoke-tests the production domain
   and the OneSignal service worker.

`vercel.json` turns off Vercel's own Git auto-deploys, so deploys happen only through this pipeline, after the checks pass.

One-time setup:

1. Create the project: run `npx vercel link` locally, or import it once in the Vercel dashboard.
   Then set the `NEXT_PUBLIC_*` env vars for Production and Preview.
2. Get the IDs from `.vercel/project.json` (`orgId`, `projectId`) and create a token under
   Vercel → Account Settings → Tokens.
3. GitHub repo → **Settings → Secrets and variables → Actions**:
   - Secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`
   - Variable: `FRONTEND_URL` = production domain, e.g. `https://frontend-assignment.vercel.app`
4. Push to `main`.
