-- Covering indexes for composite foreign keys to optimize deletes and joins

CREATE INDEX IF NOT EXISTS idx_daily_logs_template_owner
  ON public.daily_logs (template_id, owner_id);

CREATE INDEX IF NOT EXISTS idx_project_milestones_project_owner
  ON public.project_milestones (project_id, owner_id);

CREATE INDEX IF NOT EXISTS idx_project_activity_project_owner
  ON public.project_activity (project_id, owner_id);

CREATE INDEX IF NOT EXISTS idx_project_activity_milestone_owner
  ON public.project_activity (milestone_id, owner_id)
  WHERE milestone_id IS NOT NULL;
