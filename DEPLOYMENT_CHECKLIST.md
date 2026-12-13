# ATKR Voyage — Production Deployment Checklist

Use this checklist before pushing Phase 06 changes to GitHub or deploying ATKR Voyage to Vercel + Supabase.

---

## 1. Local Code, Repository & Environment Hygiene

- [x] Verify `.gitignore` excludes `.env*` (except `!.env.example`), `/node_modules`, `/.next/`, `/coverage`, `/test-results`, `/playwright-report`, and local IDE files.
- [x] Verify `.env.example` contains placeholder values only (`NEXT_PUBLIC_SUPABASE_URL=`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`) with zero live keys or credentials.
- [x] Verify `package-lock.json` is committed cleanly alongside `package.json`.
- [x] Verify zero `SUPABASE_SERVICE_ROLE_KEY` references exist anywhere in browser or server code.
- [x] Confirm verification suite passes after final edits:
  - `npm ci`
  - `npm run lint`
  - `npm run typecheck`
  - `npm run test`
  - `npm run build` (and empty-env guest-mode build check)
  - `npm run test:e2e`
  - `npm audit --omit=dev`

---

## 2. Supabase PostgreSQL & Auth Configuration (Required for Cloud Sync Only)

*(Skip Section 2 if deploying in Guest-Only Mode.)*

1. **Apply Database Migrations in Order** (via Supabase SQL Editor or Supabase CLI on project `aousnxveivbzpiqvmlhy`):
   - [ ] `supabase/migrations/0001_initial_schema.sql` — 10 tables, composite foreign keys, version non-overlap triggers, strict `TO authenticated` RLS policies, `apply_sync_mutation`, and `delete_my_cloud_data`.
   - [ ] `supabase/migrations/0002_covering_fk_indexes.sql` — covering indexes on composite foreign keys (`daily_logs`, `project_milestones`, `project_activity`).
2. **Enable Auth Providers** (**Authentication -> Providers**):
   - [ ] **Email** enabled (sign-in / sign-up / password reset).
   - [ ] *(Optional)* **Google OAuth** configured if desired.
3. **Configure Auth Redirects** (**Authentication -> URL Configuration**):
   - [ ] Set **Site URL** to `https://atkr-voyage.vercel.app` (no trailing slash mismatch; match `NEXT_PUBLIC_SITE_URL`).
   - [ ] Add to **Redirect URLs**:
     - `https://atkr-voyage.vercel.app/auth/callback`
     - `https://atkr-voyage.vercel.app/auth/update-password`
     - `http://localhost:3000/auth/callback` (local testing)

---

## 3. GitHub Upload Commands (Run Only When Authorized)

Inspect `git status` before staging so `.env.local` and untracked scratch files are never staged:

```bash
git status --short
git add .env.example app components features lib public supabase tests next.config.ts package.json package-lock.json PRODUCTION_AUDIT.md DEPLOYMENT_CHECKLIST.md README.md
git commit -m "Phase 06 production audit, WCAG contrast & LCP optimization, and deployment docs"
git push origin main
```

*(Never commit `.env.local`; never force-push `main`.)*

---

## 4. Vercel Deployment Configuration

1. Connect the `AceHarsha/ATKR_Voyage` GitHub repository in **Vercel** (`Framework Preset: Next.js`, default `next build` / `npm install`).
2. Set Environment Variables in **Vercel -> Project Settings -> Environment Variables** (for Production & Preview if testing cloud mode):
   - `NEXT_PUBLIC_SUPABASE_URL` = `https://aousnxveivbzpiqvmlhy.supabase.co`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` = your publishable key (`sb_publishable_...`)
   - `NEXT_PUBLIC_SITE_URL` = `https://atkr-voyage.vercel.app`
3. Trigger a fresh **Production Redeploy** after saving environment variables (`NEXT_PUBLIC_*` values are embedded during `next build`).

---

## 5. Post-Deploy Live Verification Steps

- [ ] **Health Check:** Open `https://atkr-voyage.vercel.app/api/health` and verify `{"ok":true,"app":"ATKR Voyage","supabaseConfigured":true}` (or `false` if Guest-only).
- [ ] **Live RLS Isolation Test (Required Before Cloud Release Sign-off):**
  Create two dedicated non-personal test accounts in Supabase Auth and run:
  ```bash
  SUPABASE_TEST_URL=https://aousnxveivbzpiqvmlhy.supabase.co \
  SUPABASE_TEST_PUBLISHABLE_KEY=<your-publishable-key> \
  TEST_USER_A_EMAIL=<user-a@example.com> \
  TEST_USER_A_PASSWORD=<pass-a> \
  TEST_USER_B_EMAIL=<user-b@example.com> \
  TEST_USER_B_PASSWORD=<pass-b> \
  node tests/integration/rls-check.mjs
  ```
- [ ] **Auth Callback & Guest Migration QA:** Sign up/sign in via `/auth`, confirm `/auth/callback` lands on `/dashboard` without open redirect issues, migrate sample guest data, and confirm cloud counts appear on a second device/browser profile.
- [ ] **Conflict & Deletion QA:** Edit the same day offline on two signed-in devices, reconnect both, confirm the Sync Conflict modal surfaces, and test **Delete Cloud Records** in `/settings`.
- [ ] **Physical Device PWA QA:**
  - Android Chrome: Install app -> launch standalone -> log tasks -> toggle Airplane Mode -> reopen `/dashboard` and `/tasks` -> reconnect.
  - iPhone iOS Safari: Share -> Add to Home Screen -> launch standalone -> verify bottom nav safe-area clearance and offline task persistence.
