-- ATKR Voyage Initial Schema, Constraints, Indexes, RLS Policies, and Atomic Sync RPC
-- Designed for PostgreSQL 15+ / Supabase

-- 1. Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL CHECK (char_length(trim(display_name)) BETWEEN 1 AND 80),
  timezone text NOT NULL DEFAULT 'Asia/Kolkata' CHECK (char_length(trim(timezone)) BETWEEN 1 AND 100),
  theme text NOT NULL DEFAULT 'system' CHECK (theme IN ('dark', 'light', 'system')),
  tracking_start_date date NOT NULL DEFAULT CURRENT_DATE,
  preferences jsonb NOT NULL DEFAULT '{}'::jsonb,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Task Templates (versioned by effective date range per stable_task_key)
CREATE TABLE IF NOT EXISTS public.task_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  stable_task_key text NOT NULL CHECK (char_length(trim(stable_task_key)) BETWEEN 1 AND 64),
  category text NOT NULL CHECK (category IN (
    'programming','mathematics','communication','computation','development',
    'fcc','quant','varc','lrdi','custom'
  )),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 120),
  instruction text NOT NULL CHECK (char_length(trim(instruction)) BETWEEN 1 AND 280),
  mode text NOT NULL CHECK (mode IN ('counter', 'checklist', 'composite')),
  target_count integer NOT NULL CHECK (target_count BETWEEN 1 AND 100),
  unit text NOT NULL CHECK (char_length(trim(unit)) BETWEEN 1 AND 40),
  requirement_schema jsonb NOT NULL DEFAULT '[]'::jsonb,
  is_core boolean NOT NULL DEFAULT true,
  active boolean NOT NULL DEFAULT true,
  effective_from date NOT NULL,
  effective_to date NULL,
  planned_minutes integer NOT NULL CHECK (planned_minutes BETWEEN 1 AND 600),
  resource_category text NOT NULL CHECK (resource_category IN (
    'programming','mathematics','communication','computation','development',
    'fcc','quant','varc','lrdi','exam_sources'
  )),
  icon text NOT NULL DEFAULT 'code-2' CHECK (char_length(trim(icon)) BETWEEN 1 AND 40),
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order BETWEEN 0 AND 500),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT task_templates_date_order CHECK (effective_to IS NULL OR effective_to > effective_from),
  CONSTRAINT task_templates_id_owner_unique UNIQUE (id, owner_id)
);

CREATE INDEX IF NOT EXISTS idx_task_templates_owner_key_dates
  ON public.task_templates (owner_id, stable_task_key, effective_from, effective_to);

-- Trigger to prevent overlapping [effective_from, effective_to) ranges for a stable_task_key
CREATE OR REPLACE FUNCTION public.prevent_overlapping_task_template_versions()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.task_templates t
    WHERE t.owner_id = NEW.owner_id
      AND t.stable_task_key = NEW.stable_task_key
      AND t.id <> NEW.id
      AND daterange(t.effective_from, COALESCE(t.effective_to, 'infinity'::date), '[)')
       && daterange(NEW.effective_from, COALESCE(NEW.effective_to, 'infinity'::date), '[)')
  ) THEN
    RAISE EXCEPTION 'Overlapping effective date range for stable_task_key %', NEW.stable_task_key;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_overlapping_task_template_versions ON public.task_templates;
CREATE TRIGGER trg_prevent_overlapping_task_template_versions
  BEFORE INSERT OR UPDATE ON public.task_templates
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_overlapping_task_template_versions();

-- 3. Daily Logs
CREATE TABLE IF NOT EXISTS public.daily_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date date NOT NULL,
  task_key text NOT NULL CHECK (char_length(trim(task_key)) BETWEEN 1 AND 64),
  template_id uuid NOT NULL,
  template_snapshot jsonb NOT NULL,
  actual_count integer NOT NULL DEFAULT 0 CHECK (actual_count >= 0 AND actual_count <= 500),
  requirement_state jsonb NOT NULL DEFAULT '{}'::jsonb,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 4000),
  evidence_url text NULL CHECK (
    evidence_url IS NULL OR (char_length(evidence_url) <= 2048 AND evidence_url ~* '^https?://')
  ),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT daily_logs_owner_date_key_unique UNIQUE (owner_id, local_date, task_key),
  CONSTRAINT daily_logs_template_owner_fk FOREIGN KEY (template_id, owner_id)
    REFERENCES public.task_templates (id, owner_id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS idx_daily_logs_owner_date
  ON public.daily_logs (owner_id, local_date DESC);

-- 4. Focus Sessions
CREATE TABLE IF NOT EXISTS public.focus_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date date NOT NULL,
  task_key text NULL CHECK (task_key IS NULL OR char_length(trim(task_key)) BETWEEN 1 AND 64),
  started_at timestamptz NOT NULL,
  ended_at timestamptz NULL,
  elapsed_seconds integer NOT NULL DEFAULT 0 CHECK (elapsed_seconds >= 0 AND elapsed_seconds <= 86400),
  planned_minutes integer NOT NULL DEFAULT 25 CHECK (planned_minutes BETWEEN 1 AND 240),
  status text NOT NULL CHECK (status IN ('running', 'paused', 'completed', 'ended')),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_focus_sessions_owner_date
  ON public.focus_sessions (owner_id, local_date DESC);

-- 5. Projects
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 140),
  problem_statement text NOT NULL DEFAULT '' CHECK (char_length(problem_statement) <= 2000),
  target_users text NOT NULL DEFAULT '' CHECK (char_length(target_users) <= 500),
  description text NOT NULL DEFAULT '' CHECK (char_length(description) <= 4000),
  status text NOT NULL DEFAULT 'planned' CHECK (status IN ('planned', 'active', 'completed')),
  repository_url text NULL CHECK (
    repository_url IS NULL OR (char_length(repository_url) <= 2048 AND repository_url ~* '^https?://')
  ),
  demo_url text NULL CHECK (
    demo_url IS NULL OR (char_length(demo_url) <= 2048 AND demo_url ~* '^https?://')
  ),
  archived_at timestamptz NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT projects_id_owner_unique UNIQUE (id, owner_id)
);

CREATE INDEX IF NOT EXISTS idx_projects_owner_status
  ON public.projects (owner_id, status) WHERE archived_at IS NULL;

-- 6. Project Milestones
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL,
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 200),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed')),
  completed_at timestamptz NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT milestones_id_owner_unique UNIQUE (id, owner_id),
  CONSTRAINT milestones_project_owner_fk FOREIGN KEY (project_id, owner_id)
    REFERENCES public.projects (id, owner_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_project_milestones_owner_project
  ON public.project_milestones (owner_id, project_id);

-- 7. Project Activity
CREATE TABLE IF NOT EXISTS public.project_activity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id uuid NOT NULL,
  milestone_id uuid NULL,
  local_date date NOT NULL,
  notes text NOT NULL CHECK (char_length(trim(notes)) BETWEEN 1 AND 2000),
  evidence_url text NULL CHECK (
    evidence_url IS NULL OR (char_length(evidence_url) <= 2048 AND evidence_url ~* '^https?://')
  ),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT activity_project_owner_fk FOREIGN KEY (project_id, owner_id)
    REFERENCES public.projects (id, owner_id) ON DELETE CASCADE,
  CONSTRAINT activity_milestone_owner_fk FOREIGN KEY (milestone_id, owner_id)
    REFERENCES public.project_milestones (id, owner_id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_project_activity_owner_date
  ON public.project_activity (owner_id, local_date DESC);

-- 8. Communication Logs (daily completion flags live strictly in daily_logs)
CREATE TABLE IF NOT EXISTS public.communication_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  local_date date NOT NULL,
  topic text NOT NULL CHECK (char_length(trim(topic)) BETWEEN 1 AND 280),
  video_url text NULL CHECK (
    video_url IS NULL OR (char_length(video_url) <= 2048 AND video_url ~* '^https?://')
  ),
  self_assessment jsonb NOT NULL DEFAULT '{"clarity":3,"confidence":3,"fluency":3,"structure":3}'::jsonb,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 4000),
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT communication_logs_owner_date_unique UNIQUE (owner_id, local_date)
);

CREATE INDEX IF NOT EXISTS idx_communication_logs_owner_date
  ON public.communication_logs (owner_id, local_date DESC);

-- 9. Resource Bookmarks
CREATE TABLE IF NOT EXISTS public.resource_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  seed_resource_id text NULL CHECK (seed_resource_id IS NULL OR char_length(seed_resource_id) <= 128),
  title text NOT NULL CHECK (char_length(trim(title)) BETWEEN 1 AND 140),
  url text NOT NULL CHECK (char_length(url) <= 2048 AND url ~* '^https?://'),
  category text NOT NULL CHECK (category IN (
    'programming','mathematics','communication','computation','development',
    'fcc','quant','varc','lrdi','exam_sources'
  )),
  level text NOT NULL DEFAULT 'mixed' CHECK (level IN ('beginner', 'intermediate', 'advanced', 'mixed')),
  favorite boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '' CHECK (char_length(notes) <= 2000),
  archived_at timestamptz NULL,
  revision integer NOT NULL DEFAULT 1 CHECK (revision >= 1),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_resource_bookmarks_owner_cat
  ON public.resource_bookmarks (owner_id, category) WHERE archived_at IS NULL;

-- 10. Sync Mutations (idempotency log)
CREATE TABLE IF NOT EXISTS public.sync_mutations (
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mutation_id uuid NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  result_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (owner_id, mutation_id)
);

-- Enable Row Level Security on every user-owned table
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.focus_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_activity ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communication_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.resource_bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sync_mutations ENABLE ROW LEVEL SECURITY;

-- Strict owner-only RLS policies (TO authenticated + (SELECT auth.uid()) = owner_id)
DO $$
DECLARE
  tbl text;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles',
    'task_templates',
    'daily_logs',
    'focus_sessions',
    'projects',
    'project_milestones',
    'project_activity',
    'communication_logs',
    'resource_bookmarks',
    'sync_mutations'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "%1$s_select_own" ON public.%1$s', tbl);
    EXECUTE format(
      'CREATE POLICY "%1$s_select_own" ON public.%1$s FOR SELECT TO authenticated USING ((SELECT auth.uid()) = owner_id)',
      tbl
    );

    EXECUTE format('DROP POLICY IF EXISTS "%1$s_insert_own" ON public.%1$s', tbl);
    EXECUTE format(
      'CREATE POLICY "%1$s_insert_own" ON public.%1$s FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = owner_id)',
      tbl
    );

    EXECUTE format('DROP POLICY IF EXISTS "%1$s_update_own" ON public.%1$s', tbl);
    EXECUTE format(
      'CREATE POLICY "%1$s_update_own" ON public.%1$s FOR UPDATE TO authenticated USING ((SELECT auth.uid()) = owner_id) WITH CHECK ((SELECT auth.uid()) = owner_id)',
      tbl
    );

    EXECUTE format('DROP POLICY IF EXISTS "%1$s_delete_own" ON public.%1$s', tbl);
    EXECUTE format(
      'CREATE POLICY "%1$s_delete_own" ON public.%1$s FOR DELETE TO authenticated USING ((SELECT auth.uid()) = owner_id)',
      tbl
    );
  END LOOP;
END;
$$;

-- Least-privilege atomic sync RPC (SECURITY INVOKER respects caller's JWT and RLS!)
CREATE OR REPLACE FUNCTION public.apply_sync_mutation(
  p_mutation_id uuid,
  p_entity_type text,
  p_entity_id text,
  p_operation text,
  p_expected_revision integer,
  p_payload jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
  v_existing_result jsonb;
  v_current_rev integer;
  v_server_record jsonb;
  v_new_rev integer;
  v_now timestamptz := now();
  v_result jsonb;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_operation NOT IN ('upsert', 'delete') THEN
    RAISE EXCEPTION 'Unsupported sync operation: %', p_operation;
  END IF;

  -- Idempotency check
  SELECT result_metadata INTO v_existing_result
  FROM public.sync_mutations
  WHERE owner_id = v_uid AND mutation_id = p_mutation_id;

  IF v_existing_result IS NOT NULL THEN
    RETURN jsonb_build_object(
      'status', 'applied',
      'idempotent', true,
      'record', v_existing_result -> 'record'
    );
  END IF;

  -- Entity-specific atomic revision verification & persistence
  IF p_entity_type = 'profiles' THEN
    SELECT revision, to_jsonb(p.*) INTO v_current_rev, v_server_record
    FROM public.profiles p WHERE p.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.profiles (owner_id, display_name, timezone, theme, tracking_start_date, preferences, revision, created_at, updated_at)
    VALUES (
      v_uid,
      COALESCE(NULLIF(trim(p_payload->>'displayName'), ''), 'Student'),
      COALESCE(NULLIF(trim(p_payload->>'timezone'), ''), 'Asia/Kolkata'),
      COALESCE(p_payload->>'theme', 'system'),
      COALESCE((p_payload->>'trackingStartDate')::date, CURRENT_DATE),
      COALESCE(p_payload->'preferences', '{}'::jsonb),
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (owner_id) DO UPDATE SET
      display_name = EXCLUDED.display_name,
      timezone = EXCLUDED.timezone,
      theme = EXCLUDED.theme,
      tracking_start_date = EXCLUDED.tracking_start_date,
      preferences = EXCLUDED.preferences,
      revision = v_new_rev,
      updated_at = v_now
    RETURNING to_jsonb(profiles.*) INTO v_server_record;

  ELSIF p_entity_type = 'task_templates' THEN
    SELECT revision, to_jsonb(t.*) INTO v_current_rev, v_server_record
    FROM public.task_templates t WHERE t.id = p_entity_id::uuid AND t.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.task_templates (
      id, owner_id, stable_task_key, category, title, instruction, mode, target_count, unit,
      requirement_schema, is_core, active, effective_from, effective_to, planned_minutes,
      resource_category, icon, sort_order, revision, created_at, updated_at
    ) VALUES (
      p_entity_id::uuid,
      v_uid,
      p_payload->>'stableTaskKey',
      p_payload->>'category',
      p_payload->>'title',
      p_payload->>'instruction',
      p_payload->>'mode',
      (p_payload->>'targetCount')::integer,
      p_payload->>'unit',
      COALESCE(p_payload->'requirementSchema', '[]'::jsonb),
      COALESCE((p_payload->>'isCore')::boolean, true),
      COALESCE((p_payload->>'active')::boolean, true),
      (p_payload->>'effectiveFrom')::date,
      NULLIF(p_payload->>'effectiveTo', '')::date,
      (p_payload->>'plannedMinutes')::integer,
      p_payload->>'resourceCategory',
      COALESCE(p_payload->>'icon', 'code-2'),
      COALESCE((p_payload->>'sortOrder')::integer, 0),
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      instruction = EXCLUDED.instruction,
      target_count = EXCLUDED.target_count,
      active = EXCLUDED.active,
      effective_from = EXCLUDED.effective_from,
      effective_to = EXCLUDED.effective_to,
      planned_minutes = EXCLUDED.planned_minutes,
      revision = v_new_rev,
      updated_at = v_now
    WHERE public.task_templates.owner_id = v_uid
    RETURNING to_jsonb(task_templates.*) INTO v_server_record;

  ELSIF p_entity_type = 'daily_logs' THEN
    SELECT revision, to_jsonb(d.*) INTO v_current_rev, v_server_record
    FROM public.daily_logs d
    WHERE d.owner_id = v_uid
      AND (d.id = p_entity_id::uuid OR (d.local_date = (p_payload->>'localDate')::date AND d.task_key = p_payload->>'taskKey'))
    FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.daily_logs (
      id, owner_id, local_date, task_key, template_id, template_snapshot,
      actual_count, requirement_state, notes, evidence_url, revision, created_at, updated_at
    ) VALUES (
      COALESCE((v_server_record->>'id')::uuid, p_entity_id::uuid),
      v_uid,
      (p_payload->>'localDate')::date,
      p_payload->>'taskKey',
      (p_payload->>'templateId')::uuid,
      p_payload->'templateSnapshot',
      GREATEST(0, (p_payload->>'actualCount')::integer),
      COALESCE(p_payload->'requirementState', '{}'::jsonb),
      COALESCE(p_payload->>'notes', ''),
      NULLIF(trim(COALESCE(p_payload->>'evidenceUrl', '')), ''),
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (owner_id, local_date, task_key) DO UPDATE SET
      actual_count = EXCLUDED.actual_count,
      requirement_state = EXCLUDED.requirement_state,
      notes = EXCLUDED.notes,
      evidence_url = EXCLUDED.evidence_url,
      revision = v_new_rev,
      updated_at = v_now
    RETURNING to_jsonb(daily_logs.*) INTO v_server_record;

  ELSIF p_entity_type = 'focus_sessions' THEN
    SELECT revision, to_jsonb(f.*) INTO v_current_rev, v_server_record
    FROM public.focus_sessions f WHERE f.id = p_entity_id::uuid AND f.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.focus_sessions (
      id, owner_id, local_date, task_key, started_at, ended_at,
      elapsed_seconds, planned_minutes, status, revision, created_at, updated_at
    ) VALUES (
      p_entity_id::uuid,
      v_uid,
      (p_payload->>'localDate')::date,
      NULLIF(p_payload->>'taskKey', ''),
      (p_payload->>'startedAt')::timestamptz,
      NULLIF(p_payload->>'endedAt', '')::timestamptz,
      GREATEST(0, (p_payload->>'elapsedSeconds')::integer),
      GREATEST(1, (p_payload->>'plannedMinutes')::integer),
      p_payload->>'status',
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE SET
      ended_at = EXCLUDED.ended_at,
      elapsed_seconds = EXCLUDED.elapsed_seconds,
      status = EXCLUDED.status,
      revision = v_new_rev,
      updated_at = v_now
    WHERE public.focus_sessions.owner_id = v_uid
    RETURNING to_jsonb(focus_sessions.*) INTO v_server_record;

  ELSIF p_entity_type = 'projects' THEN
    SELECT revision, to_jsonb(pr.*) INTO v_current_rev, v_server_record
    FROM public.projects pr WHERE pr.id = p_entity_id::uuid AND pr.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.projects (
      id, owner_id, title, problem_statement, target_users, description, status,
      repository_url, demo_url, archived_at, revision, created_at, updated_at
    ) VALUES (
      p_entity_id::uuid,
      v_uid,
      p_payload->>'title',
      COALESCE(p_payload->>'problemStatement', ''),
      COALESCE(p_payload->>'targetUsers', ''),
      COALESCE(p_payload->>'description', ''),
      COALESCE(p_payload->>'status', 'planned'),
      NULLIF(trim(COALESCE(p_payload->>'repositoryUrl', '')), ''),
      NULLIF(trim(COALESCE(p_payload->>'demoUrl', '')), ''),
      NULLIF(p_payload->>'archivedAt', '')::timestamptz,
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      problem_statement = EXCLUDED.problem_statement,
      target_users = EXCLUDED.target_users,
      description = EXCLUDED.description,
      status = EXCLUDED.status,
      repository_url = EXCLUDED.repository_url,
      demo_url = EXCLUDED.demo_url,
      archived_at = EXCLUDED.archived_at,
      revision = v_new_rev,
      updated_at = v_now
    WHERE public.projects.owner_id = v_uid
    RETURNING to_jsonb(projects.*) INTO v_server_record;

  ELSIF p_entity_type = 'project_milestones' THEN
    SELECT revision, to_jsonb(pm.*) INTO v_current_rev, v_server_record
    FROM public.project_milestones pm WHERE pm.id = p_entity_id::uuid AND pm.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.project_milestones (
      id, owner_id, project_id, title, status, completed_at, revision, created_at, updated_at
    ) VALUES (
      p_entity_id::uuid,
      v_uid,
      (p_payload->>'projectId')::uuid,
      p_payload->>'title',
      COALESCE(p_payload->>'status', 'pending'),
      NULLIF(p_payload->>'completedAt', '')::timestamptz,
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      status = EXCLUDED.status,
      completed_at = EXCLUDED.completed_at,
      revision = v_new_rev,
      updated_at = v_now
    WHERE public.project_milestones.owner_id = v_uid
    RETURNING to_jsonb(project_milestones.*) INTO v_server_record;

  ELSIF p_entity_type = 'project_activity' THEN
    SELECT revision, to_jsonb(pa.*) INTO v_current_rev, v_server_record
    FROM public.project_activity pa WHERE pa.id = p_entity_id::uuid AND pa.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.project_activity (
      id, owner_id, project_id, milestone_id, local_date, notes, evidence_url, revision, created_at, updated_at
    ) VALUES (
      p_entity_id::uuid,
      v_uid,
      (p_payload->>'projectId')::uuid,
      NULLIF(p_payload->>'milestoneId', '')::uuid,
      (p_payload->>'localDate')::date,
      p_payload->>'notes',
      NULLIF(trim(COALESCE(p_payload->>'evidenceUrl', '')), ''),
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE SET
      notes = EXCLUDED.notes,
      evidence_url = EXCLUDED.evidence_url,
      revision = v_new_rev,
      updated_at = v_now
    WHERE public.project_activity.owner_id = v_uid
    RETURNING to_jsonb(project_activity.*) INTO v_server_record;

  ELSIF p_entity_type = 'communication_logs' THEN
    SELECT revision, to_jsonb(cl.*) INTO v_current_rev, v_server_record
    FROM public.communication_logs cl
    WHERE cl.owner_id = v_uid AND (cl.id = p_entity_id::uuid OR cl.local_date = (p_payload->>'localDate')::date)
    FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.communication_logs (
      id, owner_id, local_date, topic, video_url, self_assessment, notes, revision, created_at, updated_at
    ) VALUES (
      COALESCE((v_server_record->>'id')::uuid, p_entity_id::uuid),
      v_uid,
      (p_payload->>'localDate')::date,
      p_payload->>'topic',
      NULLIF(trim(COALESCE(p_payload->>'videoUrl', '')), ''),
      COALESCE(p_payload->'selfAssessment', '{"clarity":3,"confidence":3,"fluency":3,"structure":3}'::jsonb),
      COALESCE(p_payload->>'notes', ''),
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (owner_id, local_date) DO UPDATE SET
      topic = EXCLUDED.topic,
      video_url = EXCLUDED.video_url,
      self_assessment = EXCLUDED.self_assessment,
      notes = EXCLUDED.notes,
      revision = v_new_rev,
      updated_at = v_now
    RETURNING to_jsonb(communication_logs.*) INTO v_server_record;

  ELSIF p_entity_type = 'resource_bookmarks' THEN
    SELECT revision, to_jsonb(rb.*) INTO v_current_rev, v_server_record
    FROM public.resource_bookmarks rb WHERE rb.id = p_entity_id::uuid AND rb.owner_id = v_uid FOR UPDATE;

    IF v_current_rev IS NOT NULL AND p_expected_revision <> v_current_rev THEN
      RETURN jsonb_build_object('status', 'conflict', 'server_revision', v_current_rev, 'server_record', v_server_record);
    END IF;

    v_new_rev := COALESCE(v_current_rev, 0) + 1;
    INSERT INTO public.resource_bookmarks (
      id, owner_id, seed_resource_id, title, url, category, level, favorite, notes, archived_at, revision, created_at, updated_at
    ) VALUES (
      p_entity_id::uuid,
      v_uid,
      NULLIF(p_payload->>'seedResourceId', ''),
      p_payload->>'title',
      p_payload->>'url',
      p_payload->>'category',
      COALESCE(p_payload->>'level', 'mixed'),
      COALESCE((p_payload->>'favorite')::boolean, false),
      COALESCE(p_payload->>'notes', ''),
      NULLIF(p_payload->>'archivedAt', '')::timestamptz,
      v_new_rev,
      v_now,
      v_now
    )
    ON CONFLICT (id) DO UPDATE SET
      title = EXCLUDED.title,
      url = EXCLUDED.url,
      category = EXCLUDED.category,
      level = EXCLUDED.level,
      favorite = EXCLUDED.favorite,
      notes = EXCLUDED.notes,
      archived_at = EXCLUDED.archived_at,
      revision = v_new_rev,
      updated_at = v_now
    WHERE public.resource_bookmarks.owner_id = v_uid
    RETURNING to_jsonb(resource_bookmarks.*) INTO v_server_record;

  ELSE
    RAISE EXCEPTION 'Unsupported entity type: %', p_entity_type;
  END IF;

  v_result := jsonb_build_object('status', 'applied', 'idempotent', false, 'record', v_server_record);

  INSERT INTO public.sync_mutations (owner_id, mutation_id, entity_type, entity_id, result_metadata)
  VALUES (v_uid, p_mutation_id, p_entity_type, p_entity_id, v_result);

  RETURN v_result;
END;
$$;

-- User-initiated deletion of all user-owned cloud records (authenticated caller only)
CREATE OR REPLACE FUNCTION public.delete_my_cloud_data()
RETURNS void
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
  v_uid uuid;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  DELETE FROM public.project_activity WHERE owner_id = v_uid;
  DELETE FROM public.project_milestones WHERE owner_id = v_uid;
  DELETE FROM public.projects WHERE owner_id = v_uid;
  DELETE FROM public.daily_logs WHERE owner_id = v_uid;
  DELETE FROM public.focus_sessions WHERE owner_id = v_uid;
  DELETE FROM public.communication_logs WHERE owner_id = v_uid;
  DELETE FROM public.resource_bookmarks WHERE owner_id = v_uid;
  DELETE FROM public.task_templates WHERE owner_id = v_uid;
  DELETE FROM public.sync_mutations WHERE owner_id = v_uid;
  DELETE FROM public.profiles WHERE owner_id = v_uid;
END;
$$;
