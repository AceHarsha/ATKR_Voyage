# ATKR Voyage — Phase 06 Production Readiness & Security Audit Report

**Project:** ATKR Voyage (`atkr-voyage@0.1.0`)  
**Stack:** Next.js `16.5.1` (Turbopack, `cacheComponents: true`, `reactCompiler: true`), React `19.3.1`, TypeScript `^5`, Tailwind CSS `4.3.3`, Dexie `^4.4.7`, Recharts `^3.11.3`, Zod `^4.6.7`, `@supabase/ssr` `^0.12.7`, `@supabase/supabase-js` `^2.120.0`  
**Node.js Runtime Tested:** `v26.13.1`  
**Release Status:** **`READY_FOR_GUEST_MODE_DEPLOYMENT`**  
*(Full production cloud release remains pending manual Supabase Authentication URL Configuration and live two-account RLS / cross-device sync verification.)*

---

## 1. Files Inspected

- **App Routes & Layout (`app/`):** `app/layout.tsx`, `app/globals.css`, `app/page.tsx`, `app/dashboard/page.tsx`, `app/tasks/page.tsx`, `app/resources/page.tsx`, `app/analytics/page.tsx`, `app/calendar/page.tsx`, `app/projects/page.tsx`, `app/communication/page.tsx`, `app/focus/page.tsx`, `app/settings/page.tsx`, `app/auth/page.tsx`, `app/auth/callback/route.ts`, `app/auth/auth-code-error/page.tsx`, `app/auth/update-password/page.tsx`, `app/offline/page.tsx`, `app/manifest.ts`, `app/api/health/route.ts`, `proxy.ts`
- **Components (`components/`):** `components/layout/AppShell.tsx`, `components/providers/VoyageProvider.tsx`, `components/tasks/TaskCard.tsx`, `components/charts/AnalyticsCharts.tsx`, `components/sync/SyncModals.tsx`
- **Engine, Seeds, Storage, Sync & Security (`lib/`, `features/`):** `lib/dates.ts`, `lib/seeds/tasks.ts`, `lib/seeds/resources.ts`, `lib/storage/db.ts`, `lib/storage/repository.ts`, `lib/supabase/config.ts`, `lib/supabase/client.ts`, `lib/supabase/server.ts`, `lib/supabase/proxy.ts`, `lib/validation.ts`, `features/task-engine/calculations.ts`, `features/sync/cloud-sync.ts`
- **Database, PWA & Config:** `supabase/migrations/0001_initial_schema.sql`, `supabase/migrations/0002_covering_fk_indexes.sql`, `public/sw.js`, `next.config.ts`, `package.json`, `tsconfig.json`, `eslint.config.mjs`, `.gitignore`, `.env.example`, `README.md`
- **Tests (`tests/`):** `tests/unit/task-engine.test.ts`, `tests/unit/validation-and-security.test.ts`, `tests/integration/rls-check.mjs`, `tests/e2e/voyage.spec.ts`

---

## 2. Bugs Identified & Fixed

| # | Severity | Issue Identified | Applied Fix |
|---|---|---|---|
| 1 | High (Cloud Sync) | `lib/seeds/tasks.ts` generated non-UUID template IDs (`${ownerId}__tpl__${task.id}__v1`), causing Postgres `p_entity_id::uuid` errors during Supabase RPC sync. | Added `deterministicUuid(seed)` producing valid RFC 4122 v4 UUIDs per owner/template; covered by Vitest unit test. |
| 2 | High (Data Integrity / Sync) | `applyBackupImport` in `lib/storage/repository.ts` did not remap legacy non-UUID IDs cleanly across foreign keys or call `enqueueMutation` for imported/migrated entities; `restoreDailyLogSnapshot` could not support Redo. | Updated `applyBackupImport` to remap non-UUID template/project/milestone IDs while preserving foreign keys, enqueue sync mutations for all imported entities, and return displaced `DailyLog \| null` from `restoreDailyLogSnapshot`. |
| 3 | High (Cloud Sync Reliability) | `features/sync/cloud-sync.ts` did not check remote `profiles` before seeding in Step 1, ignored RPC seed errors, and could return `'synced'` even if Step 3 pull queries failed. | Added remote `profiles` check, verified RPC seed responses, and propagated Step 3 pull errors as `{ status: 'failed', errorMessage }`. |
| 4 | Medium (Security / Secrets) | `.env.example` contained live Supabase project URL/publishable key and deployment URL instead of blank placeholders. | Restored `.env.example` to blank placeholders for `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` and `http://localhost:3000` for `NEXT_PUBLIC_SITE_URL`; verified `.env.local` is excluded via `.gitignore`. |
| 5 | Medium (Functional / Account Isolation) | `/tasks` lacked Redo support alongside Undo, and switching/signing out of cloud accounts retained prior `undoStack` / sync error state in memory. | Added `redoStack` and `redoLastTaskAction()` in `VoyageProvider.tsx`, cleared stacks and sync errors on user ID transitions and sign-out, and wired the Redo button in `app/tasks/page.tsx`. |
| 6 | Medium (Security Headers & SW Cache) | Static `next.config.ts` had CSP only on `/sw.js` (none on `/(.*)`), unused starter Next.js boilerplate SVGs existed in `public/`, and `public/sw.js` checked `set-cookie` (stripped by the Fetch spec in Service Workers). | Added app-wide CSP + `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, and `Permissions-Policy` in `next.config.ts`; updated `sw.js` to check `vary.includes('cookie')` and `cache-control`; removed starter boilerplate assets and created `app/icon.svg`. |
| 7 | Medium (Accessibility — WCAG AA) | Dark mode `--color-primary` (`#3B82F6`) with white text (`#FFFFFF`) failed WCAG AA contrast (`3.67:1 < 4.5:1`); `--color-success` (`#34D399`) and `--color-danger` (`#FB7185`) posed dark-mode white-text contrast risk; `TaskCard.tsx` failed `label-content-name-mismatch` (`aria-label="Increase ... count"` vs visible `"Add 1"`); `AnalyticsCharts.tsx` used `<h3>` directly below `<h1>` (`heading-order`). | Added `--color-primary-solid` (`#1D4ED8`), `--color-success-solid` (`#047857`), and `--color-danger-solid` (`#BE123C`) tokens in `app/globals.css`, applied across all solid white-text controls; updated `TaskCard.tsx` `aria-label` to `` `Add 1 to ${template.title}` ``; updated `AnalyticsCharts.tsx` headings to `<h2>`. |
| 8 | Medium (Performance / LCP / CLS) | `VoyageProvider.tsx` blocked `ready` on remote `supabase.auth.getUser()`; `AppShell.tsx` eagerly bundled `SyncModals`; `app/page.tsx` hid content behind `!ready` causing a `0.483` CLS shift and `3402ms` LCP race condition; `/dashboard` skeleton had no hero content (`3716ms` LCP). | Switched `VoyageProvider.tsx` startup auth check to local `getSession()` with non-blocking background `getUser()`, lazy-loaded `SyncModals` via `next/dynamic`, added `experimental.optimizePackageImports` for `lucide-react` and `recharts`, rendered `app/page.tsx` immediately with `0` CLS (redirecting returning users cleanly), and aligned `/dashboard` + `/analytics` loading cards with final layout geometry. |

---

## 3. Audit Module Results

### 3.1 Functional Testing & Consistency Engine (`Asia/Kolkata`)
Verified via Vitest (`13/13` passing) and Playwright E2E (`12/12` passing):
- All 9 daily ATKR Voyage core tasks (`16` daily problem targets, `195` planned daily minutes) verified end-to-end.
- Partial completion (`composite` and `checklist` modes), overachievement recording (retaining actual problem totals without inflating strict 9-task percentage), Undo & Redo, confirmed Day Reset (preserving historical days), optional custom tasks (excluded from strict core streak/percentage), and prospective future-effective template versioning all pass.
- Resource Hub, Project Lab, Communication Lab, Focus timer (timestamp-based survival across reloads), Voyager companion reactions, JSON/CSV exports, and JSON backup import preview/merge all pass in E2E tests.
- IST (`Asia/Kolkata`) midnight rollover, calendar month/year/leap-year transitions, strict percentage math, empty/zero-baseline handling, and historical snapshot preservation pass in unit tests.

### 3.2 Security Verification
- **RLS & Authorization:** `supabase/migrations/0001_initial_schema.sql` enforces RLS (`TO authenticated` + `(SELECT auth.uid()) = owner_id`) across all 10 tables plus `SECURITY INVOKER` RPCs (`apply_sync_mutation`, `delete_my_cloud_data`), composite FKs, and version non-overlap triggers. `supabase/migrations/0002_covering_fk_indexes.sql` adds covering FK indexes. *Live multi-account RLS execution is currently `SKIPPED` pending two user-supplied test accounts.*
- **Secrets & Environment:** Only `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` are read (`lib/supabase/config.ts`). Zero `service_role` key usage anywhere in the codebase. `.gitignore` excludes `.env*` (`!.env.example`), verified via `git check-ignore -v .env.local`. `.env.example` holds placeholder values only.
- **Auth & Open Redirect:** `app/auth/callback/route.ts` sanitizes `next` with `getSafeRedirectPath` (allowing only relative single-slash paths); verified via Playwright test on `/auth/callback?next=//evil.example`. Note: browsers normalizing backslashes on relative redirects should be watched, though relative paths with `?next=/\\...` remain constrained under origin or can be tightened further if OAuth custom redirects expand. `proxy.ts` invokes `supabase.auth.getClaims()` for SSR session refresh without blocking guest routes.
- **XSS & CSP:** All URLs stored via Zod (`lib/validation.ts`) enforce `http:` / `https:` protocols (`isSafeHttpUrl`); no `dangerouslySetInnerHTML`. App-wide CSP in `next.config.ts` sets `default-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, and restricts `connect-src` to `'self' https://*.supabase.co wss://*.supabase.co`.
  - **Architectural Trade-off Documented:** Static `script-src` retains `'unsafe-inline'` because Next.js `16.5.1` with `cacheComponents: true` requires static prerendering for offline App Shells, whereas nonce-based CSP forces dynamic SSR rendering. This intentionally trades `Best Practices: 96` (Lighthouse `inspector-issues`) for offline PWA shell availability.
- **CSV Formula Injection:** `escapeCsvCell` in `lib/validation.ts` prefixes leading `=`, `+`, `-`, `@`, `\t`, `\r` with `'`, verified by unit tests.
- **Dependencies:** `npm audit --omit=dev` returned `0` vulnerabilities across production dependencies.
- **Account Isolation & SW Privacy:** Account switches and sign-outs purge client undo/redo/sync error state and query Dexie strictly by `ownerId`. `public/sw.js` bypasses `/api/`, `/auth`, `/sw.js`, `Authorization` headers, and responses with `cache-control: private`/`no-store` or `vary: cookie`.

### 3.3 Cloud Synchronization Status
- **Code & Offline Queue Verified:** Offline queue persistence, deterministic UUID keys, JSON import sync enqueueing, and error propagation on failed pull/push are implemented and verified in TypeScript/unit tests.
- **Pending Live Cloud Verification:** Because two live Supabase test user credentials are not present in this environment (and Supabase Auth Dashboard `Site URL` / `Redirect URLs` for `aousnxveivbzpiqvmlhy` still require manual configuration), live guest-to-account upload, laptop <-> smartphone sync, concurrent conflict resolution on Supabase, network recovery mid-sync, and live `delete_my_cloud_data` RPC execution are **UNVERIFIED / PENDING**.

### 3.4 Mobile, Accessibility & PWA Verification
- **Viewport Overflow Check (Playwright Chromium):** Zero horizontal overflow (`scrollWidth <= innerWidth`) verified across all **9** requested widths (`320`, `360`, `375`, `390`, `412`, `430`, `768`, `1024`, `1440` px) across all **9** app routes.
- **PWA Assets (`app/manifest.ts`, `public/icons/`, `public/sw.js`):** Valid manifest (`start_url: '/dashboard'`, `display: 'standalone'`), `192x192`, `512x512`, `512x512` maskable icon, and `180x180` Apple touch icon present and verified; offline `/offline` precache & offline route navigation verified in Chromium.
- **Physical Device Status:** **UNVERIFIED.** Automated headless Chromium simulation passed, while physical Android Chrome and iOS Safari home-screen installation, notch safe-area insets on hardware, and OS-level offline relaunch require post-deployment verification. Background Web Push notifications are not implemented (no VAPID server/keys); study reminders are in-app plus downloadable `.ics`.

### 3.5 Resource Hub Audit (40 Unique Seeded URLs)
- **Automated Probe + Browser/Curl Check:** `37/40` returned `HTTP 200` to `fetch`; `https://tutorial.math.lamar.edu/` returned `HTTP 200` (`Paul's Online Notes`) in Playwright Chromium + `curl`; `https://leetcode.com/problemset/` and `https://gateoverflow.in/` returned `HTTP 403` (Cloudflare anti-bot challenge). All `40` unique URLs remain valid; all external links use `rel="noopener noreferrer"` and safe-URL checks.

---

## 4. Actual Verification Command Results

Run after all code edits on Node `v26.13.1`:

| Command | Outcome | Notes |
|---|---|---|
| `npm ci` | **PASS** | `479` packages installed (`0` vulnerabilities; `eslint` v10 peer warnings from `eslint-config-next` ignored cleanly). |
| `npm run lint` | **PASS** | `0` errors, `0` warnings. |
| `npm run typecheck` | **PASS** | `0` errors (`tsc --noEmit`). |
| `npm run test` | **PASS** | `2` files, `13/13` tests (`task-engine`: 8, `validation-and-security`: 5). |
| `NEXT_PUBLIC_SUPABASE_URL="" NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="" NEXT_PUBLIC_SITE_URL="" npm run build` | **PASS** | `20/20` routes compiled cleanly in empty-env guest configuration. |
| `npm run build` | **PASS** | `20/20` routes built cleanly (`next build` with `.env.local`). |
| `npm run test:e2e` | **PASS** | `12/12` Playwright Chromium tests (`4.3s`). |
| `npm audit --omit=dev` | **PASS** | `0` production vulnerabilities. |
| `node tests/integration/rls-check.mjs` | **SKIPPED** | Live RLS env vars (`SUPABASE_TEST_*`, `TEST_USER_*`) not provided. |

---

## 5. Actual Mobile Lighthouse Scores (Production Build)

Measured via `npx --yes lighthouse` against `next start` with Chromium headless (targets: Perf >= `90`, A11y >= `95`, Best Practices >= `95`, SEO >= `90`, LCP <= `2500ms`, CLS <= `0.1`):

| Route | Perf | A11y | Best Practices | SEO | FCP | LCP | CLS | TBT (INP proxy) | Target Status |
|---|---|---|---|---|---|---|---|---|---|
| `/` | **100** | **100** | **96** | **100** | `756ms` | `756ms` | `0` | `8ms` | Meets all targets |
| `/dashboard` | **100** | **100** | **96** | **100** | `757ms` | `757ms` | `0.0175` | `8ms` | Meets all targets |
| `/analytics` | **86** | **100** | **96** | **100** | `756ms` | `4227ms` | `0.0439` | `36ms` | Below Perf/LCP target (`86`, `4227ms` under Slow 4G due to client IndexedDB read + lazy-loaded Recharts chart render); all other targets met |

*(Note: Lighthouse lab traces report `TBT` rather than live user `INP`, which was `null` in cold-load traces. Improvement from baseline `/dashboard` Perf `89` / LCP `3716ms` / A11y `96` -> Perf `100` / LCP `757ms` / A11y `100`.)*

---

## 6. Deployment Blockers & Next Actions

1. **Before Cloud / Full Production Verification (`READY_FOR_FULL_PRODUCTION_DEPLOYMENT`):**
   - In Supabase Dashboard (`aousnxveivbzpiqvmlhy`), ensure both `supabase/migrations/0001_initial_schema.sql` and `supabase/migrations/0002_covering_fk_indexes.sql` are applied.
   - Configure **Supabase Authentication -> URL Configuration**: set **Site URL** to `https://atkr-voyage.vercel.app` and add `https://atkr-voyage.vercel.app/auth/callback` (plus `http://localhost:3000/auth/callback`) to **Redirect URLs**.
   - Create two test accounts and run `node tests/integration/rls-check.mjs` plus live laptop <-> phone multi-device sync QA.
2. **Physical Device QA:** Install the deployed HTTPS app on Android Chrome and iOS Safari and confirm standalone mode, safe areas, and offline reopening.
3. **Guest Mode Release:** Ready immediately with zero credentials (`READY_FOR_GUEST_MODE_DEPLOYMENT`).
