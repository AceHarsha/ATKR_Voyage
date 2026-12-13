# ATKR Voyage — Supabase Integration, Cloud Sync & RLS Verification Report

**Supabase Project Reference:** `aousnxveivbzpiqvmlhy`  
**Supabase API URL:** `https://aousnxveivbzpiqvmlhy.supabase.co`  
**Vercel Production URL:** `https://atkr-voyage.vercel.app`  
**Framework:** Next.js `16.5.1` (`@supabase/ssr@^0.12.7`, `@supabase/supabase-js@^2.120.0`, `dexie@^4.4.7`)  
**Status:** **`INTEGRATED_LIVE_TESTING_PENDING`**

---

## 1. Environment Configuration & Client Integration Audit

- **Browser Client ([lib/supabase/client.ts](lib/supabase/client.ts)):** Singleton `createBrowserClient` initialized strictly with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` via `getSupabaseConfig()`. Never uses `service_role` or `sb_secret_*` keys.
- **Server SSR Client ([lib/supabase/server.ts](lib/supabase/server.ts)) & Proxy ([proxy.ts](proxy.ts), [lib/supabase/proxy.ts](lib/supabase/proxy.ts)):** Cookie-backed `createServerClient` reads and refreshes JWT claims (`supabase.auth.getClaims()`) in Next.js 16 `proxy.ts` without blocking guest-mode routes.
- **Configuration Validation & Actionable Errors ([lib/supabase/config.ts](lib/supabase/config.ts)):** `getSupabaseConfigIssue()` validates URL protocol (`http://` / `https://`) and rejects accidental `sb_secret_*` / `service_role` tokens in browser variables, surfacing actionable configuration diagnostics on `/auth` and `/settings`. `getSiteUrl()` enforces canonical `http://` / `https://` scheme formatting and strips trailing slashes.
- **Local vs Production Environment Split:**
  - `.env.local` (gitignored via `.gitignore`): sets `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
  - `.env.example` (git-tracked): retains blank placeholder values only.
  - Vercel project `atkr-voyage` (`prj_xEs9P4aUpejwu3Bt0IsbnzTdMt1A`): all three variables scoped strictly to `production` target so preview/development branches remain isolated from production user data.

---

## 2. Database Schema & Migration Audit (`aousnxveivbzpiqvmlhy`)

### 2.1 Live Schema Inspection (Read-Only Queries)
Verified live against `aousnxveivbzpiqvmlhy`:
- **Applied Migrations (`list_migrations`):**
  1. `20261212200436` — `initial_schema` ([`0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql))
  2. `20261212200453` — `covering_fk_indexes` ([`0002_covering_fk_indexes.sql`](supabase/migrations/0002_covering_fk_indexes.sql))
- **Pending Non-Destructive Corrective Migration (Awaiting Approval):**
  3. [`0003_restrict_rpc_execute_privileges.sql`](supabase/migrations/0003_restrict_rpc_execute_privileges.sql) — Prepared locally after read-only privilege checks showed Postgres default `EXECUTE` grants allowed `anon` to invoke `apply_sync_mutation` and `delete_my_cloud_data` (both already blocked inside plpgsql via `IF v_uid IS NULL THEN RAISE EXCEPTION 'Authentication required'`). Applying migration `0003` revokes `EXECUTE` from `PUBLIC, anon` and grants strictly to `authenticated`.
- **Tables Verified (10/10 Present, `rowsecurity = true`, 0 existing rows, `auth.users` count = 0):**
  `profiles`, `task_templates`, `daily_logs`, `focus_sessions`, `projects`, `project_milestones`, `project_activity`, `communication_logs`, `resource_bookmarks`, `sync_mutations`.
- **Constraints, Foreign Keys, Triggers & Indexes:** Verified primary keys, composite unique keys (`daily_logs_owner_date_key_unique`, `communication_logs_owner_date_unique`), composite ownership foreign keys (`daily_logs_template_owner_fk`, `milestones_project_owner_fk`, `activity_project_owner_fk`, `activity_milestone_owner_fk`), non-overlapping template version trigger (`trg_prevent_overlapping_task_template_versions`), and covering FK indexes (`0002_covering_fk_indexes.sql`).
- **Supabase Advisors (`get_advisors`):**
  - Security Advisors: **`0` findings**.
  - Performance Advisors: `12` `INFO`-level `unused_index` notices solely because all 10 tables currently contain `0` rows.

### 2.2 Destructive Statement Audit of `0001_initial_schema.sql`
- **No `TRUNCATE` statements** exist anywhere in any migration.
- **No unrestricted `UPDATE` statements** exist anywhere in migrations.
- **No table/schema `DROP TABLE` statements** exist; only idempotent trigger/policy replacement (`DROP TRIGGER IF EXISTS trg_prevent_overlapping_task_template_versions` prior to recreate, and `DROP POLICY IF EXISTS ...` inside `DO $$ ... END $$` before immediate policy recreate).
- **`DELETE` statements appear strictly inside `CREATE OR REPLACE FUNCTION public.delete_my_cloud_data()`** (`lines 707–716`), scoped explicitly to `WHERE owner_id = v_uid` after verifying `v_uid := auth.uid()` is non-null (`SECURITY INVOKER`). Nothing executes on migration run unless an authenticated caller invokes the RPC for their own data.

---

## 3. Cloud Synchronization Verification Report

- **Local-First Architecture Preserved:** Dexie IndexedDB (`lib/storage/db.ts`, `lib/storage/repository.ts`) stores all guest and authenticated offline workspaces scoped strictly by `ownerId`, with FIFO `queuedMutations` and `syncConflicts`.
- **Idempotency & Conflict Safety ([`features/sync/cloud-sync.ts`](features/sync/cloud-sync.ts), `apply_sync_mutation`):**
  - Deterministic UUID seeds (`deterministicUuid`) keep seeded template keys compatible with Postgres `uuid` columns.
  - Every mutation carries `mutation_id` (logged in `public.sync_mutations`) and `expected_revision`; server checks revision equality under `FOR UPDATE` row locking and returns `conflict` + `server_record` rather than silently overwriting concurrent device edits.
  - Conflict resolution UI ([`components/sync/SyncModals.tsx`](components/sync/SyncModals.tsx)) supports Keep This Device, Use Cloud Version, or Merge Values.
  - `applyBackupImport` and `migrateGuestToCloud` require explicit user confirmation on overlap (`merge_keep_cloud` / `merge_prefer_guest`) and enqueue mutations cleanly for cloud upload.
- **Phase 07 Sync Enhancements Applied:**
  - Added `'connecting'` status alongside `'local'` (`Guest mode`), `'syncing'`, `'synced'` (`All changes synced`), `'offline_pending'` (`Offline - changes saved locally`), `'conflict'` (`Conflict detected`), and `'failed'` (`Sync failed`) in [`components/ui/StatusBadge.tsx`](components/ui/StatusBadge.tsx).
  - Surfaced sync state, `lastSyncedAt` timestamp, actionable `syncError` details, and manual `Sync Now` / `Retry Sync` controls on both Dashboard ([`app/dashboard/page.tsx`](app/dashboard/page.tsx)) and Settings/Profile ([`app/settings/page.tsx`](app/settings/page.tsx)).
  - Fixed trailing-sync concurrency (`syncPendingAgainRef` loop) and React concurrent state updates (`authOwnerIdRef`) inside [`components/providers/VoyageProvider.tsx`](components/providers/VoyageProvider.tsx).
  - Separated transient network failures (`offline_pending` with actionable retry message) from genuine session expiration in [`features/sync/cloud-sync.ts`](features/sync/cloud-sync.ts).

---

## 4. Security & RLS Verification Report

- **Database RLS Policies:** All 10 `public` tables enforce 4 policies each (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) restricted to `TO authenticated` with `(SELECT auth.uid()) = owner_id` (both `USING` and `WITH CHECK` on updates).
- **RPC Ownership & Least Privilege:** Both `apply_sync_mutation` and `delete_my_cloud_data` use `SECURITY INVOKER` with `SET search_path = ''` and explicit `auth.uid() IS NOT NULL` validation. Pending non-destructive migration [`0003_restrict_rpc_execute_privileges.sql`](supabase/migrations/0003_restrict_rpc_execute_privileges.sql) removes default `PUBLIC`/`anon` `EXECUTE` privileges.
- **Live Unauthenticated (`anon`) Verification Executed:**
  - `GET https://aousnxveivbzpiqvmlhy.supabase.co/rest/v1/profiles?select=*` (using publishable key only) -> `[]` (`HTTP 200` empty set; `anon` blocked).
  - `POST https://aousnxveivbzpiqvmlhy.supabase.co/rest/v1/rpc/delete_my_cloud_data` (without user JWT) -> `HTTP 400`, `{"code":"P0001","message":"Authentication required"}`.
- **Auth Callback & Open-Redirect Safety ([`app/auth/callback/route.ts`](app/auth/callback/route.ts)):** Validates `next` parameter (`getSafeRedirectPath`) rejecting protocol-relative (`//`), backslash (`/\`), and scheme (`://`) redirects; verified via Playwright against `//evil.example` and `/\evil.example`.
- **Service Worker & Client Isolation:** [`public/sw.js`](public/sw.js) skips caching `/api/*`, `/auth*`, `Authorization` headers, `vary: cookie`, and `cache-control: private`/`no-store`. Sign-out calls `supabase.auth.signOut()`, clears account-scoped IndexedDB via `clearOwnerLocalData(ownerId)`, and resets undo/redo/sync states.

---

## 5. Authentication & Live Test Matrix (`TC01`–`TC15`)

| Test Case | Description | Status | Notes |
|---|---|---|---|
| TC01 | Supabase connection succeeds | **PASS (Partial)** | `/auth/v1/settings` & Vercel `/api/health` (`supabaseConfigured: true`) verified; `psql`/REST accessible. |
| TC02 | New user registration works | **PENDING LIVE TEST** | UI/code verified; Email signup enabled (`mailer_autoconfirm: false`); awaits Auth Redirect URL setup + test account. |
| TC03 | Email login & session persistence | **PENDING LIVE TEST** | Client/proxy refresh (`getClaims()`) & session listeners verified in code; awaits live test account. |
| TC04 | Daily progress persisted to Supabase | **PENDING LIVE TEST** | RPC schema & mappers verified; awaits signed-in test run. |
| TC05 | Cross-browser same-account sync | **PENDING LIVE TEST** | Pending two browser sessions with test account. |
| TC06 | Offline progress syncs after reconnect | **VERIFIED (Local Queue) / PENDING LIVE** | Offline queue & E2E `/offline` verified in Chromium; live server replay pending test account. |
| TC07 | Duplicate records/mutations prevented | **VERIFIED (Schema & Unit) / PENDING LIVE** | `sync_mutations(owner_id, mutation_id)` PK + unique constraints & unit UUID tests pass. |
| TC08 | Weekly/monthly analytics accurate | **PASS (Local Unit & E2E)** | 8 task-engine unit tests + E2E Playwright analytics assertions pass. |
| TC09 | Guest migration preserves progress | **VERIFIED (Repo Unit/Code) / PENDING LIVE** | Confirmation modal + non-UUID remapping + enqueue verified; live upload pending test account. |
| TC10 | Logout & account switching isolation | **VERIFIED (Code) / PENDING LIVE** | Unsynced guard, `clearOwnerLocalData`, and state reset verified in code. |
| TC11 | Cross-account RLS security test | **SKIPPED (`rls-check.mjs`)** | Requires two dedicated `TEST_USER_A_*` and `TEST_USER_B_*` credentials. |
| TC12 | Password recovery works | **PENDING LIVE TEST** | `/auth` reset + `/auth/callback` + `/auth/update-password` verified; awaits Supabase Auth URL setup. |
| TC13 | Auth works on deployed Vercel domain | **PENDING REDEPLOY & URL CONFIG** | Requires Supabase Auth `Site URL` + `/auth/callback` config and user-approved push/redeploy of Phase 06/07 changes. |
| TC14 | Installed smartphone PWA sync | **PENDING PHYSICAL DEVICE** | Chromium desktop/mobile simulation passes; physical Android Chrome & iOS Safari testing pending deploy. |
| TC15 | Guest mode works without Supabase env | **PASS** | Verified via empty-env `next build` (`20/20` routes) + 12/12 Playwright E2E tests. |
