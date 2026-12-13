# ATKR Voyage — Vercel & Supabase Production Deployment Checklist

**Vercel Project:** `atkr-voyage` (`prj_xEs9P4aUpejwu3Bt0IsbnzTdMt1A`)  
**Production URL:** `https://atkr-voyage.vercel.app`  
**GitHub Repository:** `https://github.com/AceHarsha/ATKR_Voyage` (`main` branch)  
**Supabase Project:** `aousnxveivbzpiqvmlhy` (`https://aousnxveivbzpiqvmlhy.supabase.co`)

---

## 1. Environment Configuration Status

- [x] **Local `.env.local`** (excluded from Git via `.gitignore`):
  - `NEXT_PUBLIC_SUPABASE_URL=https://aousnxveivbzpiqvmlhy.supabase.co`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<configured-in-env-local>`
  - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
- [x] **Template `.env.example`** (safe placeholder values only, zero secrets/keys):
  - `NEXT_PUBLIC_SUPABASE_URL=`
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=`
  - `NEXT_PUBLIC_SITE_URL=http://localhost:3000`
- [x] **Vercel Environment Variables (`prj_xEs9P4aUpejwu3Bt0IsbnzTdMt1A`):**
  Scoped strictly to **`production`** only (keeping preview/development branches isolated from production Supabase user data):
  - `NEXT_PUBLIC_SUPABASE_URL=https://aousnxveivbzpiqvmlhy.supabase.co` (`production`)
  - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<configured-in-vercel-production>` (`production`)
  - `NEXT_PUBLIC_SITE_URL=https://atkr-voyage.vercel.app` (`production`)

---

## 2. Database Migrations (`aousnxveivbzpiqvmlhy`)

- [x] `supabase/migrations/0001_initial_schema.sql` (`20261212200436`) — Applied cleanly.
- [x] `supabase/migrations/0002_covering_fk_indexes.sql` (`20261212200453`) — Applied cleanly.
- [ ] **Approve & Apply `supabase/migrations/0003_restrict_rpc_execute_privileges.sql`** (non-destructive privilege hardening revoking default `PUBLIC`/`anon` `EXECUTE` grants on `apply_sync_mutation` and `delete_my_cloud_data`, granting strictly to `authenticated`).

---

## 3. Manual Supabase Auth Configuration (Required in Dashboard)

In **Supabase Dashboard (`aousnxveivbzpiqvmlhy`) -> Authentication -> URL Configuration**:
- [ ] Set **Site URL** to: `https://atkr-voyage.vercel.app`
- [ ] Add exact permitted **Redirect URLs**:
  - `https://atkr-voyage.vercel.app/auth/callback`
  - `https://atkr-voyage.vercel.app/auth/update-password`
  - `http://localhost:3000/auth/callback`
  - `http://localhost:3000/auth/update-password`
- [x] Verify **Authentication -> Providers -> Email** is enabled (currently `true`).
- [ ] *(Optional)* Configure **Google OAuth** under **Authentication -> Providers -> Google** if Google login is desired (currently disabled; email auth works without it).

---

## 4. Production Build, GitHub Push & Vercel Redeploy (Run Only After Approval)

Verify local clean checks first (`npm run lint && npm run typecheck && npm run test && npm run build && npm run test:e2e`), then commit and push safe files (never `.env.local`):

```bash
git status --short
git add .env.example app components features lib public supabase tests next.config.ts package.json package-lock.json README.md PRODUCTION_AUDIT.md DEPLOYMENT_CHECKLIST.md SUPABASE_INTEGRATION_REPORT.md VERCEL_DEPLOYMENT_CHECKLIST.md
git commit -m "Phase 06-07: production audit, Supabase/Vercel hardening, and sync UX updates"
git push origin main
```

Pushing `main` triggers an automatic production build & deployment on Vercel using the `production`-scoped environment variables.

---

## 5. Post-Deploy Live Verification Matrix

1. **Production Health Check:**
   Verify `https://atkr-voyage.vercel.app/api/health` returns `{"ok":true,"app":"ATKR Voyage","supabaseConfigured":true}`.
2. **Live Cross-Account RLS Isolation Test (`TC11`):**
   Create two dedicated test users (`TEST_USER_A_*`, `TEST_USER_B_*`) in Supabase Auth and run:
   ```bash
   SUPABASE_TEST_URL=https://aousnxveivbzpiqvmlhy.supabase.co \
   SUPABASE_TEST_PUBLISHABLE_KEY=<publishable-key> \
   TEST_USER_A_EMAIL=<user-a@example.com> \
   TEST_USER_A_PASSWORD=<password-a> \
   TEST_USER_B_EMAIL=<user-b@example.com> \
   TEST_USER_B_PASSWORD=<password-b> \
   node tests/integration/rls-check.mjs
   ```
3. **End-to-End Cloud Sync & Recovery QA (`TC02`–`TC10`, `TC12`–`TC14`):**
   - Register/verify a test user, test Forgot Password -> `/auth/callback?next=/auth/update-password` reset flow, test guest migration preview (`merge_keep_cloud`), log tasks on Browser A -> confirm appearance in Browser B, toggle offline edits -> reconnect -> confirm Conflict resolution modal on colliding edits, and test **Delete My Cloud Records**.
   - Install PWA on physical Android Chrome and iOS Safari and verify authentication + offline persistence + safe areas.
