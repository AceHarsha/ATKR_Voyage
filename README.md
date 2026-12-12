# ATKR Voyage — Build Skills. Stay Consistent.

ATKR Voyage is a local-first, installable Progressive Web App (PWA) built with Next.js App Router, React, TypeScript, Tailwind CSS, IndexedDB (Dexie), Recharts, and optional Supabase cloud synchronization. It helps engineering students consistently track daily practice across programming, mathematics, communication, computation structures, software development, freeCodeCamp, and Quant/VARC/LRDI aptitude.

---

## Key Capabilities

- **Guest Mode First (Zero Credentials Required):** Launches immediately using browser IndexedDB with full functionality across every module—no Supabase keys, API tokens, or account required.
- **Strict 9-Task Consistency Engine (`Asia/Kolkata` default, any IANA timezone):**
  - **Programming Ability:** >= 2 programs (`30m` suggested)
  - **Mathematical Ability:** >= 2 problems (`20m`)
  - **Communication Skills:** Video recorded **and** Video posted (`15m`)
  - **Computation Structures:** >= 2 problems **and** Real system explored (`30m`)
  - **Software Development:** Meaningful project milestone completed (`45m`)
  - **FCC - freeCodeCamp:** 1 planned lesson/exercise (configurable default, `20m`)
  - **Quantitative Aptitude:** 4 questions (`15m`)
  - **VARC:** 3 questions (`10m`)
  - **LRDI:** 3 questions (`10m`)
  - *Default totals:* `16` daily problem targets (`30d = 480`, `365d = 5840` reference projections) and `195` planned daily minutes. Overachievement is preserved in actual solved counts without inflating the strict 9-task completion score. Optional custom tasks are tracked separately.
- **Voyager Companion:** Deterministic SVG robot companion reflecting daily completion score and gently encouraging recovery after missed days, with a reduced-motion toggle.
- **Learning Modules:**
  - **Home (`/dashboard`):** Progress ring, Voyager mascot, streaks, cumulative solved problems, 9 task cards, weekly calendar strip, and sync status.
  - **Daily Mission (`/tasks`):** Grouped tasks, date navigation (no future completions), filters, notes & evidence URLs, undo history, confirmed day reset, optional custom tasks, and prospective future target editor.
  - **Resource Hub (`/resources`):** Curated external platforms across all categories + exam sources, search, difficulty/favorite filters, custom bookmarks, personal notes, deterministic daily topic rotation, and practice outcome log. Opening external links never auto-completes tasks.
  - **Progress Analytics (`/analytics`):** 7-day / 30-day / month / year filters, lazy-loaded Recharts charts, category breakdown, 6 milestones, CSV export (spreadsheet formula-injection escaped), and JSON export.
  - **Consistency Calendar (`/calendar`):** Monday-first month grid, 16-week contribution heatmap with 6 bands, and clickable day history editor.
  - **Project Lab (`/projects`):** Project definitions, repo/demo URLs, milestones, and daily contribution logs.
  - **Communication Lab (`/communication`):** Monday–Sunday speaking topic rotation, outline prompts, optional 1–3 minute rehearsal timer, video link, notes, and 4 self-ratings.
  - **Focus Mode (`/focus`):** Timestamp-accurate 25/5 Pomodoro timer surviving reloads and backgrounding, separate from planned time budgets.
  - **Profile & Settings (`/settings`):** Display name, theme (`dark` / `light` / `system`), IANA timezone, language/difficulty preferences, in-app study reminder, recurring `.ics` calendar export, JSON backup import with preview/conflict merge, and cloud sync controls.

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm ci
   ```
2. **Optional environment variables:**
   Copy `.env.example` to `.env.local` if connecting Supabase cloud sync:
   ```bash
   cp .env.example .env.local
   ```
   Leave `.env.local` unconfigured to run in **Guest Mode**.
3. **Start local development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

---

## Database & Cloud Sync Setup (Supabase)

1. Create a free Supabase project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase project and execute the full migration file:
   [`supabase/migrations/0001_initial_schema.sql`](supabase/migrations/0001_initial_schema.sql)
   This creates all 10 tables (`profiles`, `task_templates`, `daily_logs`, `focus_sessions`, `projects`, `project_milestones`, `project_activity`, `communication_logs`, `resource_bookmarks`, `sync_mutations`), composite foreign keys, version non-overlap triggers, strict Row Level Security (`TO authenticated` + `(SELECT auth.uid()) = owner_id`), and the `SECURITY INVOKER` `apply_sync_mutation` + `delete_my_cloud_data` RPCs.
3. In **Supabase Authentication -> Providers**, enable **Email** (and optionally **Google OAuth**).
4. In **Supabase Authentication -> URL Configuration**, add your redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://<your-vercel-domain>/auth/callback`
5. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `NEXT_PUBLIC_SITE_URL` in `.env.local` (never commit `.env.local` or any service role key).

---

## Testing & Quality Verification

- **Linting & Type Checking:**
  ```bash
  npm run lint
  npm run typecheck
  ```
- **Unit & Security Validation Tests (Vitest):**
  ```bash
  npm run test
  ```
- **Production Build:**
  ```bash
  npm run build
  ```
- **End-to-End Browser Tests (Playwright Chromium against production build):**
  ```bash
  npm run test:e2e
  ```
- **Optional Live Supabase RLS Isolation Check:**
  Create two test accounts in your Supabase project, set `SUPABASE_TEST_URL`, `SUPABASE_TEST_PUBLISHABLE_KEY`, `TEST_USER_A_EMAIL`, `TEST_USER_A_PASSWORD`, `TEST_USER_B_EMAIL`, `TEST_USER_B_PASSWORD`, and run:
  ```bash
  node tests/integration/rls-check.mjs
  ```

---

## GitHub & Vercel Deployment

1. **Push to GitHub:**
   Ensure `.env.local` is ignored (verified in `.gitignore`) and commit `package-lock.json` along with all source files:
   ```bash
   git add .
   git commit -m "Implement ATKR Voyage full-stack PWA"
   git push -u origin main
   ```
2. **Deploy on Vercel:**
   - Import the GitHub repository in [Vercel](https://vercel.com) using the **Next.js** framework preset (no custom build overrides needed).
   - Add environment variables if using cloud sync:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     - `NEXT_PUBLIC_SITE_URL` (set to your live `https://...vercel.app` URL)
   - Trigger a production redeploy after updating environment variables.
   - Add `https://<your-vercel-domain>/auth/callback` to Supabase Auth Redirect URLs.

---

## Smartphone PWA Installation

### Android (Chrome)
1. Visit your deployed HTTPS URL in Chrome.
2. Tap the **Install ATKR Voyage** prompt (or tap Chrome's `⋮` menu -> **Install app** / **Add to Home screen**).
3. Launch Voyager directly from your home screen in standalone mode.

### iPhone / iPad (Safari)
1. Open your deployed HTTPS URL in **Safari**.
2. Tap the **Share** button (`⎋`).
3. Scroll and tap **Add to Home Screen**.
4. Ensure **Open as Web App** is enabled and tap **Add**.

---

## Notes, Verification Observations & Known Limitations

- **External Resource Link Check:** During development, 37 of 40 unique seeded URLs returned `HTTP 200` directly. `https://leetcode.com/problemset/` and `https://gateoverflow.in/` returned `HTTP 403` to automated `fetch` probes (anti-bot protection on programmatic clients; accessible in standard browsers), and `https://tutorial.math.lamar.edu/` returned a connection error during the automated probe. All links remain optional external references.
- **Notifications:** Study reminders provide an in-app banner while open and a downloadable recurring `.ics` calendar file in your chosen timezone. Background Web Push notifications are currently unconfigured (no VAPID keys or push scheduler included) and are clearly disclosed as unavailable in Settings.
- **Companion Scope:** Voyager is an in-app dashboard companion, not a native Android or iOS home-screen widget.
- **Physical Device Verification:** Responsive layouts (`320px` through `1440px`), offline service worker caching, and PWA manifest/icons were verified in automated headless Chromium; physical iOS Safari and Android Chrome installation should be confirmed after Vercel HTTPS deployment.
