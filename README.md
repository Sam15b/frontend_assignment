# StarClinch Notification System — Frontend

| | |
|---|---|
| Live website + admin panel | https://frontendassignment-tau.vercel.app |
| Backend API (Render) | https://backend-assignment-mkw2.onrender.com/api |
| Walkthrough video | _added after recording_ |

### Log in as admin

1. Open https://frontendassignment-tau.vercel.app/login. The free Render backend sleeps when idle, so the first
   request can take 30–60 s (the site shows "Waking up the server…").
2. Sign in with the demo admin account. Its email and password are shared with the submission; they are not
   committed here.
3. Admins land on **Notification Settings** (`/admin/notifications`). **Logs** (`/admin/logs`) shows every send.

For the user side, register at `/register` and click **Enable browser notifications** on the dashboard (not in an
incognito window: browsers block push there). Logging in and out then fires the Login and Logout triggers.

**Triggers built:** Login, Logout, Not logged in for 1 day, Not logged in for 1 week, Password reset, Order placed.

Next.js app for the StarClinch notification assignment. It has two parts:

- **Website:** users register, log in, log out, book artists, reset their password and subscribe to browser push.
  These actions are the **triggers**.
- **Admin panel:** one table where **rows are triggers** and **columns are WhatsApp, Email and Web Push**. Each
  **cell is a template**: the admin can create, edit, test send and switch it on or off from that cell.

| | |
|---|---|
| Stack | Next.js 16 (App Router, Cache Components, React Compiler), React 19, TypeScript, Tailwind CSS 4, TanStack Query 5, React Hook Form + Zod, sonner, OneSignal Web SDK |
| Hosting | Vercel |
| Backend | Django REST API on Render (`backend_assignment` repo) |
| CI/CD | GitHub Actions → lint, typecheck, unit tests, build → Vercel CLI deploy (preview on PR, production on `main`) |

## Features

**Website**

| Route | What it does | Trigger fired |
|-------|--------------|---------------|
| `/` | Landing page: what triggers and channels are, API status badge | — |
| `/register` | Create an account (optional WhatsApp number, E.164) | — |
| `/login` | Log in, redirects admins to Notification Settings | `login` |
| Header **Log out** | Logs out (button locks while pending, so one goodbye set) | `logout` |
| `/forgot-password`, `/reset-password` | Request a reset link by email, set a new password | `password_reset` |
| `/dashboard` | Readiness per channel + **Enable browser notifications** | — |
| `/profile` | Edit name and WhatsApp number | — |
| `/shop` | Book an artist, order history | `order_placed` |
| (none) | Staying away 1 day / 1 week is detected by the backend cron | `inactive_1d`, `inactive_1w` |

**Admin** (`/admin`, staff only; the API enforces this too)

- **Notification Settings** (`/admin/notifications`): the matrix. Summary strip, sticky header, stacked cards on mobile.
  - Empty cell → **Create template**.
  - Filled cell → preview text, **on/off switch** (optimistic), WhatsApp approval badge (template mode only), last-test dot,
    **Edit**, **Test**, **View logs**.
  - Rows: **Add trigger** (event or inactivity "fire after N minutes/hours/days"), Edit, **Fire now** (me or a user
    id), Activate/Deactivate, Delete (custom triggers only).
- **Template editor** (side sheet): channel forms with counters and backend-matching limits, a **variable picker**
  that inserts `{{variable}}` at the caret, unknown-variable warnings, per-template sample values, and a live preview
  skin per channel (inbox card with sandboxed HTML, WhatsApp bubble, browser notification). There is also a server
  preview.
- **WhatsApp send mode** comes from the backend (`whatsapp_mode` in the matrix response):
  - `text` (default): WhatsApp is edited, saved and tested exactly like Email. The message is sent as a normal
    WhatsApp text with the variables filled in, with no Meta template or approval. The recipient must have messaged
    the business number in the last 24 hours.
  - `template`: the Meta lifecycle below.
- **WhatsApp lifecycle** (template mode) without opening Meta:
  - DRAFT → **Submit for approval** → PENDING (auto-sync every 15 s) → APPROVED / REJECTED (with the reason).
  - Meta's rules are pre-checked in the form.
  - Editing an approved text asks first and creates a new version.
- **Test send**: sends to the admin, or to an override email or phone. Web Push goes to this browser. The dialog shows
  the outcome in plain words and offers **Turn on now** after a successful test.
- **Logs** (`/admin/logs`): 24 h summary tiles, filters synced to the URL, a table with status and skip reasons, and a
  detail sheet with the rendered message. Refreshes while rows are queued.

## Local setup

```bash
npm install
cp .env.example .env.local      # point NEXT_PUBLIC_API_URL at the Django API
npm run dev                     # http://localhost:3000
```

Run the backend locally too (see its README) or point `NEXT_PUBLIC_API_URL` at the Render API. Web Push needs a
OneSignal app whose Site URL is the origin you are using; `localhost` is allowed for local testing.

## Scripts

| Command | What it does |
|---------|--------------|
| `npm run dev` | Dev server |
| `npm run lint` | ESLint (Next + React Compiler rules) |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest + Testing Library unit/component tests |
| `npm run build` | Production build |

## Environment variables

Only public values. They are inlined at build time, so redeploy after changing them.

| Variable | Example |
|----------|---------|
| `NEXT_PUBLIC_API_URL` | `https://<backend>.onrender.com/api` |
| `NEXT_PUBLIC_ONESIGNAL_APP_ID` | OneSignal app whose Site URL is this deployment's origin (empty = push disabled) |
| `NEXT_PUBLIC_SITE_NAME` | `StarClinch Demo` |

## How it works

- **Auth:**
  - JWT from the Django API. The access token lives in memory and sessionStorage, the refresh token in localStorage.
  - On a 401 the client refreshes once (single-flight) and retries. If that fails, the session is cleared and the
    user is sent to `/login?next=…`.
  - The session is read with `useSyncExternalStore`, so there is no hydration mismatch.
- **Data:** TanStack Query. The matrix query is the single source of truth for the admin screen; mutations invalidate
  it, and toggles update it optimistically. It polls every 30 s while a WhatsApp template is PENDING.
- **Web Push:**
  - The OneSignal Web SDK runs with its service worker at `/OneSignalSDKWorker.js`.
  - After login the browser is linked with `OneSignal.login("user_<id>")` (from `/auth/me/`; OneSignal blocks bare ids like `"1"`), so the backend targets users by
    `external_id`. The subscription id is also posted to `/api/push/subscription/` for test sends.
  - The site never calls `OneSignal.logout()`, so goodbye and "we miss you" pushes still arrive after logout.
- **Cold starts:** if the API takes more than 5 s (Render free tier waking up), a "Waking up the server…" toast appears.

## Project layout

```
src/app/                    routes: (public) auth pages, (site) user pages, admin/, error + not-found
src/components/ui/          small accessible UI kit (Button, Field, Dialog on native <dialog>, Menu, Switch…)
src/components/site/        website components (Header, guards, OneSignal provider, push card)
src/components/admin/       matrix, trigger dialogs, template editor, test send, logs
src/lib/                    api client, auth, tokens, queries, validators, editor schema, variables, labels
src/test/                   test fixtures and helpers
public/OneSignalSDKWorker.js   OneSignal service worker (must stay at the site root)
public/icon-192.png         icon shown in push notifications
```

## Manual test script

Run locally, then again on production.

1. Register user B with a phone number, then click **Enable browser notifications**. Every row of the dashboard
   readiness card should be ✅.
2. As admin, on the **Login** row:
   - From your phone, send "hi" to the Meta test business number (opens WhatsApp's 24-hour window).
   - Create the WhatsApp message, for example `Hi {{first_name}}, welcome back to {{site_name}}!` → **Save & test**.
     (Template mode only: Submit → Sync until APPROVED.)
   - Create the Email and Web Push templates.
   - Test each one, then turn all three on.
3. Do the same on the **Logout** row with different text.
4. As user B, log in and you get 3 notifications. Log out and you get 3 more.
5. As admin, toggle **Login Email** off. When user B logs in, no email arrives and Logs shows *skipped · template is
   off*. Toggle it back on.
6. As admin, edit the Logout push text, then Test. The new text arrives.
7. As admin, use **Fire now** on *Not logged in 1 week* for user B. User B gets 3 notifications.
8. On **Shop**, book an artist. The order notification arrives if its templates exist.
9. **Forgot password** sends a reset email, and the reset link works.

## Deployment (Vercel) and CI/CD

The pipeline is in `.github/workflows/ci-cd.yml`:

1. **Every push and PR:** `npm ci`, lint, typecheck, unit tests and build.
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

### Go-live checklist

1. **Vercel env (Production):** `NEXT_PUBLIC_API_URL=https://<backend>.onrender.com/api`,
   `NEXT_PUBLIC_ONESIGNAL_APP_ID=<prod app id>`, `NEXT_PUBLIC_SITE_NAME=StarClinch Demo`.
   Preview deployments can use the same API URL. Push won't work on preview domains (different origin), which is
   expected.
2. **Close the loop on the backend (Render env):** set `FRONTEND_URL`, `CORS_ALLOWED_ORIGINS` and
   `CSRF_TRUSTED_ORIGINS` to the Vercel production URL, then redeploy the backend. Password-reset links and push
   click URLs use `FRONTEND_URL`, and the push icon comes from `FRONTEND_URL/icon-192.png`.
3. **OneSignal:** the production app's Site URL must exactly match the Vercel URL (https, no path).
4. Check that `https://<project>.vercel.app/OneSignalSDKWorker.js` returns 200. The pipeline's smoke test checks
   this too.
5. **Smoke test:**
   1. Warm the backend (`/api/health/`).
   2. Register, then subscribe to push.
   3. Log in as admin. The matrix loads.
   4. Test send on each channel.
   5. The browser console shows no CORS errors.
6. Fill in the live URLs at the top of this README and run the manual test script on production.

Pitfalls: the free Render instance sleeps, so the first request after a while is slow (the app shows "Waking up the
server…"). `NEXT_PUBLIC_*` changes need a redeploy.
