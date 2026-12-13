import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getDb, GUEST_OWNER_ID } from '@/lib/storage/db';
import { makeUuid } from '@/lib/storage/repository';
import { createSeedTaskTemplates } from '@/lib/seeds/tasks';
import { DEFAULT_TIMEZONE, getLocalDateString } from '@/lib/dates';
import type {
  CommunicationLog,
  DailyLog,
  FocusSession,
  Project,
  ProjectActivity,
  ProjectMilestone,
  ResourceBookmark,
  SyncConflict,
  SyncEntityType,
  SyncStatus,
  TaskTemplate,
  UserProfile,
} from '@/lib/types';

function mapProfileFromRow(row: Record<string, unknown>): UserProfile {
  const prefs = (row.preferences ?? {}) as Record<string, unknown>;
  return {
    ownerId: String(row.owner_id),
    displayName: String(row.display_name ?? 'Student'),
    timezone: String(row.timezone ?? DEFAULT_TIMEZONE),
    theme: (row.theme as UserProfile['theme']) ?? 'system',
    trackingStartDate: String(row.tracking_start_date),
    preferences: {
      language: (prefs.language as UserProfile['preferences']['language']) ?? 'both',
      difficulty:
        (prefs.difficulty as UserProfile['preferences']['difficulty']) ?? 'beginner',
      reminderEnabled: Boolean(prefs.reminderEnabled ?? false),
      reminderTime: String(prefs.reminderTime ?? '20:00'),
      reduceMotion: Boolean(prefs.reduceMotion ?? false),
      focusWorkMinutes: Number(prefs.focusWorkMinutes ?? 25),
      focusBreakMinutes: Number(prefs.focusBreakMinutes ?? 5),
    },
    revision: Number(row.revision ?? 1),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapTemplateFromRow(row: Record<string, unknown>): TaskTemplate {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    stableTaskKey: String(row.stable_task_key),
    category: row.category as TaskTemplate['category'],
    title: String(row.title),
    instruction: String(row.instruction),
    mode: row.mode as TaskTemplate['mode'],
    targetCount: Number(row.target_count),
    unit: String(row.unit),
    requirementSchema:
      (row.requirement_schema as TaskTemplate['requirementSchema']) ?? [],
    isCore: Boolean(row.is_core),
    active: Boolean(row.active),
    effectiveFrom: String(row.effective_from),
    effectiveTo: row.effective_to ? String(row.effective_to) : null,
    plannedMinutes: Number(row.planned_minutes),
    resourceCategory: row.resource_category as TaskTemplate['resourceCategory'],
    icon: String(row.icon),
    sortOrder: Number(row.sort_order),
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapDailyLogFromRow(row: Record<string, unknown>): DailyLog {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    localDate: String(row.local_date),
    taskKey: String(row.task_key),
    templateId: String(row.template_id),
    templateSnapshot: row.template_snapshot as DailyLog['templateSnapshot'],
    actualCount: Number(row.actual_count),
    requirementState:
      (row.requirement_state as Record<string, boolean>) ?? {},
    notes: String(row.notes ?? ''),
    evidenceUrl: row.evidence_url ? String(row.evidence_url) : null,
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapFocusFromRow(row: Record<string, unknown>): FocusSession {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    localDate: String(row.local_date),
    taskKey: row.task_key ? String(row.task_key) : null,
    startedAt: String(row.started_at),
    endedAt: row.ended_at ? String(row.ended_at) : null,
    elapsedSeconds: Number(row.elapsed_seconds),
    plannedMinutes: Number(row.planned_minutes),
    status: row.status as FocusSession['status'],
    lastResumedAt: null,
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapProjectFromRow(row: Record<string, unknown>): Project {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    title: String(row.title),
    problemStatement: String(row.problem_statement ?? ''),
    targetUsers: String(row.target_users ?? ''),
    description: String(row.description ?? ''),
    status: row.status as Project['status'],
    repositoryUrl: row.repository_url ? String(row.repository_url) : null,
    demoUrl: row.demo_url ? String(row.demo_url) : null,
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapMilestoneFromRow(row: Record<string, unknown>): ProjectMilestone {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    projectId: String(row.project_id),
    title: String(row.title),
    status: row.status as ProjectMilestone['status'],
    completedAt: row.completed_at ? String(row.completed_at) : null,
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapActivityFromRow(row: Record<string, unknown>): ProjectActivity {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    projectId: String(row.project_id),
    milestoneId: row.milestone_id ? String(row.milestone_id) : null,
    localDate: String(row.local_date),
    notes: String(row.notes ?? ''),
    evidenceUrl: row.evidence_url ? String(row.evidence_url) : null,
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapCommFromRow(row: Record<string, unknown>): CommunicationLog {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    localDate: String(row.local_date),
    topic: String(row.topic),
    videoUrl: row.video_url ? String(row.video_url) : null,
    selfAssessment: row.self_assessment as CommunicationLog['selfAssessment'],
    notes: String(row.notes ?? ''),
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

function mapBookmarkFromRow(row: Record<string, unknown>): ResourceBookmark {
  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    seedResourceId: row.seed_resource_id ? String(row.seed_resource_id) : null,
    title: String(row.title),
    url: String(row.url),
    category: row.category as ResourceBookmark['category'],
    level: row.level as ResourceBookmark['level'],
    favorite: Boolean(row.favorite),
    notes: String(row.notes ?? ''),
    archivedAt: row.archived_at ? String(row.archived_at) : null,
    revision: Number(row.revision),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function applyCanonicalRecordLocally(
  entityType: SyncEntityType,
  row: Record<string, unknown>
): Promise<void> {
  const db = getDb();
  switch (entityType) {
    case 'profiles':
      await db.profiles.put(mapProfileFromRow(row));
      break;
    case 'task_templates':
      await db.taskTemplates.put(mapTemplateFromRow(row));
      break;
    case 'daily_logs':
      await db.dailyLogs.put(mapDailyLogFromRow(row));
      break;
    case 'focus_sessions':
      await db.focusSessions.put(mapFocusFromRow(row));
      break;
    case 'projects':
      await db.projects.put(mapProjectFromRow(row));
      break;
    case 'project_milestones':
      await db.projectMilestones.put(mapMilestoneFromRow(row));
      break;
    case 'project_activity':
      await db.projectActivity.put(mapActivityFromRow(row));
      break;
    case 'communication_logs':
      await db.communicationLogs.put(mapCommFromRow(row));
      break;
    case 'resource_bookmarks':
      await db.resourceBookmarks.put(mapBookmarkFromRow(row));
      break;
  }
}

export async function runCloudSync(ownerId: string): Promise<{
  status: SyncStatus;
  errorMessage?: string;
}> {
  if (ownerId === GUEST_OWNER_ID || !isSupabaseConfigured()) {
    return { status: 'local' };
  }

  const db = getDb();
  const pendingCount = await db.queuedMutations
    .where('ownerId')
    .equals(ownerId)
    .count();
  const conflictCount = await db.syncConflicts
    .where('ownerId')
    .equals(ownerId)
    .count();

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      status: conflictCount > 0 ? 'conflict' : pendingCount > 0 ? 'offline_pending' : 'local',
    };
  }

  const supabase = createClient();
  if (!supabase) return { status: 'local' };

  const {
    data: userData,
    error: userErr,
  } = await supabase.auth.getUser().catch((err: unknown) => ({
    data: { user: null },
    error: {
      message: err instanceof Error ? err.message : 'Network error',
      status: 0,
    },
  }));

  if (userErr) {
    const msg = userErr.message || 'Unable to verify authentication session.';
    const isNetwork =
      (typeof navigator !== 'undefined' && !navigator.onLine) ||
      /fetch|network|timeout|abort/i.test(msg);
    if (isNetwork) {
      return {
        status: 'offline_pending',
        errorMessage:
          'Network unreachable while verifying Supabase session. Local changes remain saved and will retry automatically.',
      };
    }
    return {
      status: 'failed',
      errorMessage: `Authentication error: ${msg}. Sign in again to synchronize.`,
    };
  }

  if (!userData.user || userData.user.id !== ownerId) {
    return {
      status: 'failed',
      errorMessage: 'Session expired or switched. Sign in again to synchronize.',
    };
  }

  // Step 1: Ensure remote profile & templates exist if brand new cloud account
  const [
    { data: remoteProfiles, error: profCheckErr },
    { data: remoteTemplates, error: tplCheckErr },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select('owner_id')
      .eq('owner_id', ownerId)
      .limit(1),
    supabase
      .from('task_templates')
      .select('id')
      .eq('owner_id', ownerId)
      .limit(1),
  ]);

  if (profCheckErr || tplCheckErr) {
    const rawMsg =
      profCheckErr?.message ?? tplCheckErr?.message ?? 'Unable to query Supabase';
    const isNetwork = /fetch|network|timeout|abort/i.test(rawMsg);
    return {
      status: isNetwork ? 'offline_pending' : 'failed',
      errorMessage: isNetwork
        ? 'Connection interrupted while checking cloud workspace. Changes are queued locally.'
        : `Cloud workspace check failed: ${rawMsg}`,
    };
  }

  const localProfile = await db.profiles.get(ownerId);
  const todayLocal = getLocalDateString(new Date(), DEFAULT_TIMEZONE);
  const trackingStart = localProfile?.trackingStartDate ?? todayLocal;

  if (!remoteProfiles || remoteProfiles.length === 0) {
    const profilePayload = localProfile ?? {
      ownerId,
      displayName: userData.user.email?.split('@')[0] ?? 'Student',
      timezone: DEFAULT_TIMEZONE,
      theme: 'system',
      trackingStartDate: trackingStart,
      preferences: {
        language: 'both',
        difficulty: 'beginner',
        reminderEnabled: false,
        reminderTime: '20:00',
        reduceMotion: false,
        focusWorkMinutes: 25,
        focusBreakMinutes: 5,
      },
      revision: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const { error: profSeedErr } = await supabase.rpc('apply_sync_mutation', {
      p_mutation_id: makeUuid(),
      p_entity_type: 'profiles',
      p_entity_id: ownerId,
      p_operation: 'upsert',
      p_expected_revision: 0,
      p_payload: profilePayload,
    });
    if (profSeedErr) {
      return { status: 'failed', errorMessage: profSeedErr.message };
    }
  }

  if (!remoteTemplates || remoteTemplates.length === 0) {
    const seedTemplates = createSeedTaskTemplates(ownerId, trackingStart);
    for (const tpl of seedTemplates) {
      const { error: tplSeedErr } = await supabase.rpc('apply_sync_mutation', {
        p_mutation_id: makeUuid(),
        p_entity_type: 'task_templates',
        p_entity_id: tpl.id,
        p_operation: 'upsert',
        p_expected_revision: 0,
        p_payload: tpl,
      });
      if (tplSeedErr) {
        return { status: 'failed', errorMessage: tplSeedErr.message };
      }
    }
  }

  // Step 2: Flush queued mutations FIFO
  const queue = await db.queuedMutations
    .where('ownerId')
    .equals(ownerId)
    .sortBy('id');

  const nowMs = Date.now();
  for (const item of queue) {
    if (item.nextRetryAt && Date.parse(item.nextRetryAt) > nowMs) {
      continue;
    }

    const { data: rpcRes, error: rpcErr } = await supabase.rpc(
      'apply_sync_mutation',
      {
        p_mutation_id: item.mutationId,
        p_entity_type: item.entityType,
        p_entity_id: item.entityId,
        p_operation: item.operation,
        p_expected_revision: item.expectedRevision,
        p_payload: item.payload,
      }
    );

    if (rpcErr) {
      const nextAttempts = item.attempts + 1;
      const delayMs = Math.min(300_000, 2000 * 2 ** nextAttempts);
      if (item.id !== undefined) {
        await db.queuedMutations.update(item.id, {
          attempts: nextAttempts,
          lastError: rpcErr.message,
          nextRetryAt: new Date(Date.now() + delayMs).toISOString(),
        });
      }
      return { status: 'failed', errorMessage: rpcErr.message };
    }

    const resObj = rpcRes as {
      status: 'applied' | 'conflict';
      record?: Record<string, unknown>;
      server_record?: Record<string, unknown>;
      server_revision?: number;
    };

    if (item.id !== undefined) {
      await db.queuedMutations.delete(item.id);
    }

    if (resObj.status === 'conflict' && resObj.server_record) {
      const conflict: SyncConflict = {
        id: makeUuid(),
        ownerId,
        mutationId: item.mutationId,
        entityType: item.entityType,
        entityId: item.entityId,
        localPayload: item.payload,
        serverRecord: resObj.server_record,
        serverRevision: Number(resObj.server_revision ?? 1),
        createdAt: new Date().toISOString(),
      };
      await db.syncConflicts.put(conflict);
    } else if (resObj.status === 'applied' && resObj.record) {
      await applyCanonicalRecordLocally(item.entityType, resObj.record);
    }
  }

  // Step 3: Pull canonical server state, skipping records with active conflicts or pending mutations
  const activeConflicts = await db.syncConflicts
    .where('ownerId')
    .equals(ownerId)
    .toArray();
  const remainingQueue = await db.queuedMutations
    .where('ownerId')
    .equals(ownerId)
    .toArray();

  const protectedKeys = new Set<string>([
    ...activeConflicts.map((c) => `${c.entityType}:${c.entityId}`),
    ...remainingQueue.map((m) => `${m.entityType}:${m.entityId}`),
  ]);

  const tables: Array<{
    type: SyncEntityType;
    query: PromiseLike<{
      data: Record<string, unknown>[] | null;
      error: { message: string } | null;
    }>;
  }> = [
    {
      type: 'profiles',
      query: supabase.from('profiles').select('*').eq('owner_id', ownerId),
    },
    {
      type: 'task_templates',
      query: supabase.from('task_templates').select('*').eq('owner_id', ownerId),
    },
    {
      type: 'daily_logs',
      query: supabase.from('daily_logs').select('*').eq('owner_id', ownerId),
    },
    {
      type: 'focus_sessions',
      query: supabase.from('focus_sessions').select('*').eq('owner_id', ownerId),
    },
    {
      type: 'projects',
      query: supabase.from('projects').select('*').eq('owner_id', ownerId),
    },
    {
      type: 'project_milestones',
      query: supabase
        .from('project_milestones')
        .select('*')
        .eq('owner_id', ownerId),
    },
    {
      type: 'project_activity',
      query: supabase
        .from('project_activity')
        .select('*')
        .eq('owner_id', ownerId),
    },
    {
      type: 'communication_logs',
      query: supabase
        .from('communication_logs')
        .select('*')
        .eq('owner_id', ownerId),
    },
    {
      type: 'resource_bookmarks',
      query: supabase
        .from('resource_bookmarks')
        .select('*')
        .eq('owner_id', ownerId),
    },
  ];

  for (const tbl of tables) {
    const { data: rows, error } = await tbl.query;
    if (error) {
      return { status: 'failed', errorMessage: error.message };
    }
    if (!rows) continue;
    for (const row of rows) {
      const entityId = String(row.id ?? row.owner_id);
      if (protectedKeys.has(`${tbl.type}:${entityId}`)) continue;
      await applyCanonicalRecordLocally(tbl.type, row);
    }
  }

  const finalConflicts = await db.syncConflicts
    .where('ownerId')
    .equals(ownerId)
    .count();
  if (finalConflicts > 0) {
    return { status: 'conflict' };
  }

  const finalQueue = await db.queuedMutations
    .where('ownerId')
    .equals(ownerId)
    .count();
  if (finalQueue > 0) {
    return { status: 'offline_pending' };
  }

  return { status: 'synced' };
}

export async function resolveSyncConflict(params: {
  conflict: SyncConflict;
  choice: 'use_cloud' | 'keep_local' | 'merged';
  mergedPayload?: Record<string, unknown>;
}): Promise<void> {
  const { conflict, choice, mergedPayload } = params;
  const db = getDb();

  if (choice === 'use_cloud') {
    await applyCanonicalRecordLocally(conflict.entityType, conflict.serverRecord);
    await db.syncConflicts.delete(conflict.id);
    return;
  }

  const payload =
    choice === 'merged' && mergedPayload ? mergedPayload : conflict.localPayload;

  await db.queuedMutations.add({
    ownerId: conflict.ownerId,
    mutationId: makeUuid(),
    entityType: conflict.entityType,
    entityId: conflict.entityId,
    operation: 'upsert',
    expectedRevision: conflict.serverRevision,
    payload: {
      ...payload,
      revision: conflict.serverRevision + 1,
      updatedAt: new Date().toISOString(),
    },
    createdAt: new Date().toISOString(),
    attempts: 0,
    lastError: null,
    nextRetryAt: null,
  });

  await db.syncConflicts.delete(conflict.id);
}
