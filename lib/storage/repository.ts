import {
  addDaysToLocalDate,
  getLocalDateString,
  DEFAULT_TIMEZONE,
} from '@/lib/dates';
import {
  createSeedTaskTemplates,
  deterministicUuid,
} from '@/lib/seeds/tasks';
import { getDb, GUEST_OWNER_ID } from '@/lib/storage/db';
import {
  isTaskComplete,
  toTemplateSnapshot,
} from '@/features/task-engine/calculations';
import type {
  CommunicationLog,
  DailyLog,
  FocusSession,
  PracticeOutcome,
  Project,
  ProjectActivity,
  ProjectMilestone,
  QueuedMutation,
  ResourceBookmark,
  ResourceCategory,
  SelfAssessment,
  SkillLevel,
  SyncConflict,
  SyncEntityType,
  TaskMode,
  TaskTemplate,
  UserProfile,
} from '@/lib/types';
import {
  backupExportSchema,
  type BackupExportData,
  escapeCsvCell,
  isSafeHttpUrl,
  userProfileSchema,
} from '@/lib/validation';

export function makeUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const GUEST_INIT_STORAGE_KEY = 'atkr_voyage_guest_initialized';

export function markGuestInitialized(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(GUEST_INIT_STORAGE_KEY, '1');
  }
}

export function isGuestInitializedFlagSet(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(GUEST_INIT_STORAGE_KEY) === '1';
}

export function clearGuestInitializedFlag(): void {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(GUEST_INIT_STORAGE_KEY);
  }
}

async function enqueueMutation(params: {
  ownerId: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  expectedRevision: number;
  payload: Record<string, unknown>;
}): Promise<void> {
  if (params.ownerId === GUEST_OWNER_ID) return;

  const db = getDb();
  const existing = await db.queuedMutations
    .where('[ownerId+entityType]')
    .equals([params.ownerId, params.entityType])
    .filter((m) => m.entityId === params.entityId && m.attempts === 0)
    .first();

  const nowIso = new Date().toISOString();
  if (existing && existing.id !== undefined) {
    await db.queuedMutations.update(existing.id, {
      mutationId: makeUuid(),
      operation: params.operation,
      payload: params.payload,
      createdAt: nowIso,
    });
    return;
  }

  const mutation: QueuedMutation = {
    ownerId: params.ownerId,
    mutationId: makeUuid(),
    entityType: params.entityType,
    entityId: params.entityId,
    operation: params.operation,
    expectedRevision: params.expectedRevision,
    payload: params.payload,
    createdAt: nowIso,
    attempts: 0,
    lastError: null,
    nextRetryAt: null,
  };
  await db.queuedMutations.add(mutation);
}

export async function ensureOwnerSeeded(
  ownerId: string,
  options?: { displayName?: string; seedDefaults?: boolean }
): Promise<UserProfile> {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const todayLocal = getLocalDateString(new Date(), DEFAULT_TIMEZONE);

  let profile = await db.profiles.get(ownerId);
  if (!profile) {
    profile = {
      ownerId,
      displayName:
        options?.displayName ?? (ownerId === GUEST_OWNER_ID ? 'Voyager' : 'Student'),
      timezone: DEFAULT_TIMEZONE,
      theme: 'system',
      trackingStartDate: todayLocal,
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
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await db.profiles.put(profile);
  }

  if (options?.seedDefaults !== false) {
    const templateCount = await db.taskTemplates
      .where('ownerId')
      .equals(ownerId)
      .count();

    if (templateCount === 0) {
      const seeds = createSeedTaskTemplates(
        ownerId,
        profile.trackingStartDate,
        nowIso
      );
      await db.taskTemplates.bulkPut(seeds);
    }
  }

  return profile;
}

export interface OwnerWorkspaceSnapshot {
  profile: UserProfile;
  taskTemplates: TaskTemplate[];
  dailyLogs: DailyLog[];
  focusSessions: FocusSession[];
  projects: Project[];
  projectMilestones: ProjectMilestone[];
  projectActivity: ProjectActivity[];
  communicationLogs: CommunicationLog[];
  resourceBookmarks: ResourceBookmark[];
  practiceOutcomes: PracticeOutcome[];
  queuedCount: number;
  conflicts: SyncConflict[];
}

export async function loadOwnerWorkspace(
  ownerId: string
): Promise<OwnerWorkspaceSnapshot> {
  const db = getDb();
  const profile = await ensureOwnerSeeded(ownerId);

  const [
    taskTemplates,
    dailyLogs,
    focusSessions,
    projects,
    projectMilestones,
    projectActivity,
    communicationLogs,
    resourceBookmarks,
    practiceOutcomes,
    queuedCount,
    conflicts,
  ] = await Promise.all([
    db.taskTemplates.where('ownerId').equals(ownerId).toArray(),
    db.dailyLogs.where('ownerId').equals(ownerId).toArray(),
    db.focusSessions.where('ownerId').equals(ownerId).toArray(),
    db.projects.where('ownerId').equals(ownerId).toArray(),
    db.projectMilestones.where('ownerId').equals(ownerId).toArray(),
    db.projectActivity.where('ownerId').equals(ownerId).toArray(),
    db.communicationLogs.where('ownerId').equals(ownerId).toArray(),
    db.resourceBookmarks.where('ownerId').equals(ownerId).toArray(),
    db.practiceOutcomes.where('ownerId').equals(ownerId).toArray(),
    db.queuedMutations.where('ownerId').equals(ownerId).count(),
    db.syncConflicts.where('ownerId').equals(ownerId).toArray(),
  ]);

  return {
    profile,
    taskTemplates,
    dailyLogs,
    focusSessions,
    projects,
    projectMilestones,
    projectActivity,
    communicationLogs,
    resourceBookmarks,
    practiceOutcomes,
    queuedCount,
    conflicts,
  };
}

export async function updateProfile(
  ownerId: string,
  patch: Partial<Omit<UserProfile, 'ownerId' | 'createdAt' | 'revision'>>
): Promise<UserProfile> {
  const db = getDb();
  const current = await ensureOwnerSeeded(ownerId);
  const expectedRevision = current.revision;
  const updated: UserProfile = {
    ...current,
    ...patch,
    preferences: patch.preferences
      ? { ...current.preferences, ...patch.preferences }
      : current.preferences,
    revision: current.revision + 1,
    updatedAt: new Date().toISOString(),
  };

  const parsed = userProfileSchema.parse(updated);
  await db.profiles.put(parsed);
  await enqueueMutation({
    ownerId,
    entityType: 'profiles',
    entityId: ownerId,
    operation: 'upsert',
    expectedRevision,
    payload: parsed as unknown as Record<string, unknown>,
  });
  return parsed;
}

export async function incrementDailyLogDelta(params: {
  ownerId: string;
  localDate: string;
  todayLocalDate: string;
  template: TaskTemplate;
  delta: number;
}): Promise<{ previousLog: DailyLog | null; nextLog: DailyLog }> {
  const { ownerId, localDate, todayLocalDate, template, delta } = params;
  if (localDate > todayLocalDate) {
    throw new Error('Future dates cannot be marked complete.');
  }

  const db = getDb();
  return db.transaction('rw', db.dailyLogs, db.queuedMutations, async () => {
    const existing =
      (await db.dailyLogs
        .where('[ownerId+localDate+taskKey]')
        .equals([ownerId, localDate, template.stableTaskKey])
        .first()) ?? null;

    const nowIso = new Date().toISOString();
    const expectedRevision = existing ? existing.revision : 0;
    const nextCount = Math.max(0, (existing?.actualCount ?? 0) + delta);

    const nextLog: DailyLog = {
      id: existing ? existing.id : makeUuid(),
      ownerId,
      localDate,
      taskKey: template.stableTaskKey,
      templateId: template.id,
      templateSnapshot: existing
        ? existing.templateSnapshot
        : toTemplateSnapshot(template),
      actualCount: nextCount,
      requirementState: existing?.requirementState ?? {},
      notes: existing?.notes ?? '',
      evidenceUrl: existing?.evidenceUrl ?? null,
      revision: expectedRevision + 1,
      createdAt: existing ? existing.createdAt : nowIso,
      updatedAt: nowIso,
    };

    await db.dailyLogs.put(nextLog);
    await enqueueMutation({
      ownerId,
      entityType: 'daily_logs',
      entityId: nextLog.id,
      operation: 'upsert',
      expectedRevision,
      payload: nextLog as unknown as Record<string, unknown>,
    });

    return { previousLog: existing, nextLog };
  });
}

export async function toggleDailyLogRequirement(params: {
  ownerId: string;
  localDate: string;
  todayLocalDate: string;
  template: TaskTemplate;
  reqId: string;
}): Promise<{ previousLog: DailyLog | null; nextValue: boolean }> {
  const { ownerId, localDate, todayLocalDate, template, reqId } = params;
  if (localDate > todayLocalDate) {
    throw new Error('Future dates cannot be marked complete.');
  }

  const db = getDb();
  return db.transaction('rw', db.dailyLogs, db.queuedMutations, async () => {
    const existing =
      (await db.dailyLogs
        .where('[ownerId+localDate+taskKey]')
        .equals([ownerId, localDate, template.stableTaskKey])
        .first()) ?? null;

    const nowIso = new Date().toISOString();
    const expectedRevision = existing ? existing.revision : 0;
    const prevState = existing?.requirementState ?? {};
    const nextValue = !prevState[reqId];
    const nextState = { ...prevState, [reqId]: nextValue };

    const nextLog: DailyLog = {
      id: existing ? existing.id : makeUuid(),
      ownerId,
      localDate,
      taskKey: template.stableTaskKey,
      templateId: template.id,
      templateSnapshot: existing
        ? existing.templateSnapshot
        : toTemplateSnapshot(template),
      actualCount: existing?.actualCount ?? 0,
      requirementState: nextState,
      notes: existing?.notes ?? '',
      evidenceUrl: existing?.evidenceUrl ?? null,
      revision: expectedRevision + 1,
      createdAt: existing ? existing.createdAt : nowIso,
      updatedAt: nowIso,
    };

    await db.dailyLogs.put(nextLog);
    await enqueueMutation({
      ownerId,
      entityType: 'daily_logs',
      entityId: nextLog.id,
      operation: 'upsert',
      expectedRevision,
      payload: nextLog as unknown as Record<string, unknown>,
    });

    return { previousLog: existing, nextValue };
  });
}

export async function upsertDailyLog(params: {
  ownerId: string;
  localDate: string;
  todayLocalDate: string;
  template: TaskTemplate;
  actualCount?: number;
  requirementState?: Record<string, boolean>;
  notes?: string;
  evidenceUrl?: string | null;
}): Promise<DailyLog> {
  const {
    ownerId,
    localDate,
    todayLocalDate,
    template,
    actualCount,
    requirementState,
    notes,
    evidenceUrl,
  } = params;

  if (localDate > todayLocalDate) {
    throw new Error('Future dates cannot be marked complete.');
  }

  if (evidenceUrl && !isSafeHttpUrl(evidenceUrl)) {
    throw new Error('Evidence link must start with http:// or https://');
  }

  const db = getDb();
  const existing = await db.dailyLogs
    .where('[ownerId+localDate+taskKey]')
    .equals([ownerId, localDate, template.stableTaskKey])
    .first();

  const nowIso = new Date().toISOString();
  const expectedRevision = existing ? existing.revision : 0;

  const nextLog: DailyLog = {
    id: existing ? existing.id : makeUuid(),
    ownerId,
    localDate,
    taskKey: template.stableTaskKey,
    templateId: template.id,
    templateSnapshot: existing ? existing.templateSnapshot : toTemplateSnapshot(template),
    actualCount:
      actualCount !== undefined
        ? Math.max(0, Math.floor(actualCount))
        : (existing?.actualCount ?? 0),
    requirementState:
      requirementState !== undefined
        ? requirementState
        : (existing?.requirementState ?? {}),
    notes: notes !== undefined ? notes.slice(0, 4000) : (existing?.notes ?? ''),
    evidenceUrl:
      evidenceUrl !== undefined
        ? evidenceUrl?.trim() || null
        : (existing?.evidenceUrl ?? null),
    revision: expectedRevision + 1,
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
  };

  await db.dailyLogs.put(nextLog);
  await enqueueMutation({
    ownerId,
    entityType: 'daily_logs',
    entityId: nextLog.id,
    operation: 'upsert',
    expectedRevision,
    payload: nextLog as unknown as Record<string, unknown>,
  });

  return nextLog;
}

export async function restoreDailyLogSnapshot(
  ownerId: string,
  localDate: string,
  taskKey: string,
  previousLog: DailyLog | null
): Promise<DailyLog | null> {
  const db = getDb();
  const current =
    (await db.dailyLogs
      .where('[ownerId+localDate+taskKey]')
      .equals([ownerId, localDate, taskKey])
      .first()) ?? null;

  if (!previousLog) {
    if (current) {
      const cleared: DailyLog = {
        ...current,
        actualCount: 0,
        requirementState: {},
        notes: '',
        evidenceUrl: null,
        revision: current.revision + 1,
        updatedAt: new Date().toISOString(),
      };
      await db.dailyLogs.put(cleared);
      await enqueueMutation({
        ownerId,
        entityType: 'daily_logs',
        entityId: cleared.id,
        operation: 'upsert',
        expectedRevision: current.revision,
        payload: cleared as unknown as Record<string, unknown>,
      });
    }
    return current;
  }

  const expectedRevision = current ? current.revision : 0;
  const restored: DailyLog = {
    ...previousLog,
    id: current ? current.id : previousLog.id,
    ownerId,
    revision: expectedRevision + 1,
    updatedAt: new Date().toISOString(),
  };
  await db.dailyLogs.put(restored);
  await enqueueMutation({
    ownerId,
    entityType: 'daily_logs',
    entityId: restored.id,
    operation: 'upsert',
    expectedRevision,
    payload: restored as unknown as Record<string, unknown>,
  });
  return current;
}

export async function resetDayLogs(
  ownerId: string,
  localDate: string
): Promise<void> {
  const db = getDb();
  const logs = await db.dailyLogs
    .where('[ownerId+localDate]')
    .equals([ownerId, localDate])
    .toArray();
  const nowIso = new Date().toISOString();

  for (const log of logs) {
    const resetLog: DailyLog = {
      ...log,
      actualCount: 0,
      requirementState: {},
      notes: '',
      evidenceUrl: null,
      revision: log.revision + 1,
      updatedAt: nowIso,
    };
    await db.dailyLogs.put(resetLog);
    await enqueueMutation({
      ownerId,
      entityType: 'daily_logs',
      entityId: resetLog.id,
      operation: 'upsert',
      expectedRevision: log.revision,
      payload: resetLog as unknown as Record<string, unknown>,
    });
  }
}

export async function updateFutureTaskTarget(params: {
  ownerId: string;
  stableTaskKey: string;
  effectiveFrom: string; // must be > todayLocalDate
  todayLocalDate: string;
  targetCount: number;
  plannedMinutes: number;
  instruction: string;
}): Promise<TaskTemplate> {
  const {
    ownerId,
    stableTaskKey,
    effectiveFrom,
    todayLocalDate,
    targetCount,
    plannedMinutes,
    instruction,
  } = params;

  if (effectiveFrom <= todayLocalDate) {
    throw new Error('Target edits apply to future dates only (tomorrow or later).');
  }

  const db = getDb();
  const versions = await db.taskTemplates
    .where('[ownerId+stableTaskKey]')
    .equals([ownerId, stableTaskKey])
    .toArray();

  versions.sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  const nowIso = new Date().toISOString();

  const exactFuture = versions.find((v) => v.effectiveFrom === effectiveFrom);
  if (exactFuture) {
    const updated: TaskTemplate = {
      ...exactFuture,
      targetCount: Math.max(1, Math.floor(targetCount)),
      plannedMinutes: Math.max(1, Math.floor(plannedMinutes)),
      instruction: instruction.trim() || exactFuture.instruction,
      revision: exactFuture.revision + 1,
      updatedAt: nowIso,
    };
    await db.taskTemplates.put(updated);
    await enqueueMutation({
      ownerId,
      entityType: 'task_templates',
      entityId: updated.id,
      operation: 'upsert',
      expectedRevision: exactFuture.revision,
      payload: updated as unknown as Record<string, unknown>,
    });
    return updated;
  }

  const covering = versions.find(
    (v) =>
      v.effectiveFrom < effectiveFrom &&
      (v.effectiveTo === null || v.effectiveTo > effectiveFrom)
  );
  const baseTemplate = covering ?? versions[versions.length - 1];
  if (!baseTemplate) {
    throw new Error(`Task template ${stableTaskKey} not found`);
  }

  const oldEffectiveTo = covering ? covering.effectiveTo : null;
  if (covering) {
    const closedOld: TaskTemplate = {
      ...covering,
      effectiveTo: effectiveFrom,
      revision: covering.revision + 1,
      updatedAt: nowIso,
    };
    await db.taskTemplates.put(closedOld);
    await enqueueMutation({
      ownerId,
      entityType: 'task_templates',
      entityId: closedOld.id,
      operation: 'upsert',
      expectedRevision: covering.revision,
      payload: closedOld as unknown as Record<string, unknown>,
    });
  }

  const nextFuture = versions.find((v) => v.effectiveFrom > effectiveFrom);
  const newEffectiveTo = nextFuture ? nextFuture.effectiveFrom : oldEffectiveTo;

  const created: TaskTemplate = {
    ...baseTemplate,
    id: makeUuid(),
    targetCount: Math.max(1, Math.floor(targetCount)),
    plannedMinutes: Math.max(1, Math.floor(plannedMinutes)),
    instruction: instruction.trim() || baseTemplate.instruction,
    effectiveFrom,
    effectiveTo: newEffectiveTo,
    revision: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await db.taskTemplates.put(created);
  await enqueueMutation({
    ownerId,
    entityType: 'task_templates',
    entityId: created.id,
    operation: 'upsert',
    expectedRevision: 0,
    payload: created as unknown as Record<string, unknown>,
  });

  return created;
}

export async function createCustomTask(params: {
  ownerId: string;
  title: string;
  instruction: string;
  mode: TaskMode;
  targetCount: number;
  unit: string;
  plannedMinutes: number;
  todayLocalDate: string;
}): Promise<TaskTemplate> {
  const db = getDb();
  const existing = await db.taskTemplates
    .where('ownerId')
    .equals(params.ownerId)
    .toArray();
  const maxOrder = existing.reduce((m, t) => Math.max(m, t.sortOrder), 9);
  const nowIso = new Date().toISOString();
  const stableTaskKey = `custom_${makeUuid().slice(0, 8)}`;

  const tpl: TaskTemplate = {
    id: makeUuid(),
    ownerId: params.ownerId,
    stableTaskKey,
    category: 'custom',
    title: params.title.trim(),
    instruction: params.instruction.trim() || 'Optional personal practice goal',
    mode: params.mode,
    targetCount: Math.max(1, Math.floor(params.targetCount)),
    unit: params.unit.trim() || 'items',
    requirementSchema:
      params.mode === 'counter'
        ? []
        : [{ id: 'done', label: 'Completed optional goal' }],
    isCore: false,
    active: true,
    effectiveFrom: params.todayLocalDate,
    effectiveTo: null,
    plannedMinutes: Math.max(1, Math.floor(params.plannedMinutes)),
    resourceCategory: 'development',
    icon: 'sparkles',
    sortOrder: maxOrder + 1,
    revision: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await db.taskTemplates.put(tpl);
  await enqueueMutation({
    ownerId: params.ownerId,
    entityType: 'task_templates',
    entityId: tpl.id,
    operation: 'upsert',
    expectedRevision: 0,
    payload: tpl as unknown as Record<string, unknown>,
  });
  return tpl;
}

export async function archiveCustomTask(
  ownerId: string,
  templateId: string,
  todayLocalDate: string
): Promise<void> {
  const db = getDb();
  const tpl = await db.taskTemplates.get(templateId);
  if (!tpl || tpl.ownerId !== ownerId) return;
  if (tpl.isCore) {
    throw new Error('Core ATKR Voyage tasks cannot be archived.');
  }
  const nowIso = new Date().toISOString();
  const updated: TaskTemplate = {
    ...tpl,
    active: false,
    effectiveTo: addDaysToLocalDate(todayLocalDate, 1),
    revision: tpl.revision + 1,
    updatedAt: nowIso,
  };
  await db.taskTemplates.put(updated);
  await enqueueMutation({
    ownerId,
    entityType: 'task_templates',
    entityId: updated.id,
    operation: 'upsert',
    expectedRevision: tpl.revision,
    payload: updated as unknown as Record<string, unknown>,
  });
}

// Focus Sessions
export async function saveFocusSession(
  ownerId: string,
  session: FocusSession,
  expectedRevision: number
): Promise<FocusSession> {
  const db = getDb();
  await db.focusSessions.put(session);
  await enqueueMutation({
    ownerId,
    entityType: 'focus_sessions',
    entityId: session.id,
    operation: 'upsert',
    expectedRevision,
    payload: session as unknown as Record<string, unknown>,
  });
  return session;
}

// Projects & Milestones & Activity
export async function upsertProject(
  ownerId: string,
  input: Omit<Project, 'id' | 'ownerId' | 'revision' | 'createdAt' | 'updatedAt'> & {
    id?: string;
  }
): Promise<Project> {
  const db = getDb();
  const existing = input.id ? await db.projects.get(input.id) : undefined;
  if (existing && existing.ownerId !== ownerId) {
    throw new Error('Unauthorized project access');
  }
  const nowIso = new Date().toISOString();
  const expectedRevision = existing ? existing.revision : 0;

  const project: Project = {
    id: existing ? existing.id : (input.id ?? makeUuid()),
    ownerId,
    title: input.title.trim(),
    problemStatement: input.problemStatement.trim(),
    targetUsers: input.targetUsers.trim(),
    description: input.description.trim(),
    status: input.status,
    repositoryUrl: input.repositoryUrl?.trim() || null,
    demoUrl: input.demoUrl?.trim() || null,
    archivedAt: input.archivedAt ?? null,
    revision: expectedRevision + 1,
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
  };

  await db.projects.put(project);
  await enqueueMutation({
    ownerId,
    entityType: 'projects',
    entityId: project.id,
    operation: 'upsert',
    expectedRevision,
    payload: project as unknown as Record<string, unknown>,
  });
  return project;
}

export async function upsertProjectMilestone(
  ownerId: string,
  input: {
    id?: string;
    projectId: string;
    title: string;
    status: 'pending' | 'completed';
  }
): Promise<ProjectMilestone> {
  const db = getDb();
  const existing = input.id
    ? await db.projectMilestones.get(input.id)
    : undefined;
  const nowIso = new Date().toISOString();
  const expectedRevision = existing ? existing.revision : 0;

  const milestone: ProjectMilestone = {
    id: existing ? existing.id : makeUuid(),
    ownerId,
    projectId: input.projectId,
    title: input.title.trim(),
    status: input.status,
    completedAt: input.status === 'completed' ? (existing?.completedAt ?? nowIso) : null,
    revision: expectedRevision + 1,
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
  };

  await db.projectMilestones.put(milestone);
  await enqueueMutation({
    ownerId,
    entityType: 'project_milestones',
    entityId: milestone.id,
    operation: 'upsert',
    expectedRevision,
    payload: milestone as unknown as Record<string, unknown>,
  });
  return milestone;
}

export async function addProjectActivity(params: {
  ownerId: string;
  projectId: string;
  milestoneId: string | null;
  localDate: string;
  notes: string;
  evidenceUrl: string | null;
}): Promise<ProjectActivity> {
  const db = getDb();
  const nowIso = new Date().toISOString();
  const activity: ProjectActivity = {
    id: makeUuid(),
    ownerId: params.ownerId,
    projectId: params.projectId,
    milestoneId: params.milestoneId,
    localDate: params.localDate,
    notes: params.notes.trim(),
    evidenceUrl: params.evidenceUrl?.trim() || null,
    revision: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  await db.projectActivity.put(activity);
  await enqueueMutation({
    ownerId: params.ownerId,
    entityType: 'project_activity',
    entityId: activity.id,
    operation: 'upsert',
    expectedRevision: 0,
    payload: activity as unknown as Record<string, unknown>,
  });
  return activity;
}

// Communication Lab
export async function upsertCommunicationLog(params: {
  ownerId: string;
  localDate: string;
  topic: string;
  videoUrl: string | null;
  selfAssessment: SelfAssessment;
  notes: string;
}): Promise<CommunicationLog> {
  const db = getDb();
  const existing = await db.communicationLogs
    .where('[ownerId+localDate]')
    .equals([params.ownerId, params.localDate])
    .first();

  const nowIso = new Date().toISOString();
  const expectedRevision = existing ? existing.revision : 0;

  const entry: CommunicationLog = {
    id: existing ? existing.id : makeUuid(),
    ownerId: params.ownerId,
    localDate: params.localDate,
    topic: params.topic.trim(),
    videoUrl: params.videoUrl?.trim() || null,
    selfAssessment: params.selfAssessment,
    notes: params.notes.slice(0, 4000),
    revision: expectedRevision + 1,
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
  };

  await db.communicationLogs.put(entry);
  await enqueueMutation({
    ownerId: params.ownerId,
    entityType: 'communication_logs',
    entityId: entry.id,
    operation: 'upsert',
    expectedRevision,
    payload: entry as unknown as Record<string, unknown>,
  });
  return entry;
}

// Resource Bookmarks & Practice Outcomes
export async function upsertResourceBookmark(
  ownerId: string,
  input: {
    id?: string;
    seedResourceId?: string | null;
    title: string;
    url: string;
    category: ResourceCategory;
    level: SkillLevel;
    favorite: boolean;
    notes: string;
    archivedAt?: string | null;
  }
): Promise<ResourceBookmark> {
  if (!isSafeHttpUrl(input.url)) {
    throw new Error('Only http:// or https:// URLs are permitted.');
  }
  const db = getDb();
  const existing = input.id
    ? await db.resourceBookmarks.get(input.id)
    : input.seedResourceId
      ? await db.resourceBookmarks
          .where('ownerId')
          .equals(ownerId)
          .filter((b) => b.seedResourceId === input.seedResourceId && !b.archivedAt)
          .first()
      : undefined;

  const nowIso = new Date().toISOString();
  const expectedRevision = existing ? existing.revision : 0;

  const bookmark: ResourceBookmark = {
    id: existing ? existing.id : makeUuid(),
    ownerId,
    seedResourceId: input.seedResourceId ?? existing?.seedResourceId ?? null,
    title: input.title.trim(),
    url: input.url.trim(),
    category: input.category,
    level: input.level,
    favorite: input.favorite,
    notes: input.notes.slice(0, 2000),
    archivedAt: input.archivedAt ?? null,
    revision: expectedRevision + 1,
    createdAt: existing ? existing.createdAt : nowIso,
    updatedAt: nowIso,
  };

  await db.resourceBookmarks.put(bookmark);
  await enqueueMutation({
    ownerId,
    entityType: 'resource_bookmarks',
    entityId: bookmark.id,
    operation: 'upsert',
    expectedRevision,
    payload: bookmark as unknown as Record<string, unknown>,
  });
  return bookmark;
}

export async function addPracticeOutcome(params: {
  ownerId: string;
  localDate: string;
  category: ResourceCategory;
  title: string;
  url: string | null;
  outcome: 'solved' | 'revisit' | 'attempted';
  notes: string;
}): Promise<PracticeOutcome> {
  if (params.url && !isSafeHttpUrl(params.url)) {
    throw new Error('Only http:// or https:// URLs are permitted.');
  }
  const db = getDb();
  const record: PracticeOutcome = {
    id: makeUuid(),
    ownerId: params.ownerId,
    localDate: params.localDate,
    category: params.category,
    title: params.title.trim(),
    url: params.url?.trim() || null,
    outcome: params.outcome,
    notes: params.notes.slice(0, 1000),
    createdAt: new Date().toISOString(),
  };
  await db.practiceOutcomes.put(record);
  return record;
}

// Exports & Imports
export async function exportOwnerJsonBackup(
  ownerId: string
): Promise<BackupExportData> {
  const snap = await loadOwnerWorkspace(ownerId);
  const payload: BackupExportData = {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    profile: snap.profile,
    taskTemplates: snap.taskTemplates,
    dailyLogs: snap.dailyLogs,
    focusSessions: snap.focusSessions,
    projects: snap.projects,
    projectMilestones: snap.projectMilestones,
    projectActivity: snap.projectActivity,
    communicationLogs: snap.communicationLogs,
    resourceBookmarks: snap.resourceBookmarks,
  };
  return backupExportSchema.parse(payload);
}

export async function exportOwnerCsvLogs(ownerId: string): Promise<string> {
  const snap = await loadOwnerWorkspace(ownerId);
  const headers = [
    'local_date',
    'task_key',
    'task_title',
    'is_core',
    'mode',
    'actual_count',
    'target_count',
    'completed',
    'requirements_json',
    'notes',
    'evidence_url',
    'updated_at',
  ];

  const sorted = [...snap.dailyLogs].sort((a, b) =>
    a.localDate === b.localDate
      ? a.taskKey.localeCompare(b.taskKey)
      : b.localDate.localeCompare(a.localDate)
  );

  const rows = sorted.map((log) => {
    const complete = isTaskComplete(log.templateSnapshot, log);
    return [
      escapeCsvCell(log.localDate),
      escapeCsvCell(log.taskKey),
      escapeCsvCell(log.templateSnapshot.title),
      escapeCsvCell(log.templateSnapshot.isCore),
      escapeCsvCell(log.templateSnapshot.mode),
      escapeCsvCell(log.actualCount),
      escapeCsvCell(log.templateSnapshot.targetCount),
      escapeCsvCell(complete),
      escapeCsvCell(JSON.stringify(log.requirementState)),
      escapeCsvCell(log.notes),
      escapeCsvCell(log.evidenceUrl ?? ''),
      escapeCsvCell(log.updatedAt),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

export interface BackupImportPreview {
  data: BackupExportData;
  counts: {
    templates: number;
    dailyLogs: number;
    focusSessions: number;
    projects: number;
    communicationLogs: number;
    resourceBookmarks: number;
  };
  conflictingDailyLogsCount: number;
}

export async function previewBackupImport(
  ownerId: string,
  rawJson: string
): Promise<BackupImportPreview> {
  if (rawJson.length > 5 * 1024 * 1024) {
    throw new Error('Import file exceeds maximum 5 MB limit.');
  }
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawJson);
  } catch {
    throw new Error('Invalid JSON syntax.');
  }
  const validated = backupExportSchema.safeParse(parsedJson);
  if (!validated.success) {
    throw new Error(
      `Invalid backup structure: ${validated.error.issues[0]?.message ?? 'schema mismatch'}`
    );
  }
  const db = getDb();
  const existingLogs = await db.dailyLogs
    .where('ownerId')
    .equals(ownerId)
    .toArray();
  const existingKeys = new Set(
    existingLogs.map((l) => `${l.localDate}::${l.taskKey}`)
  );

  let conflicts = 0;
  for (const log of validated.data.dailyLogs) {
    if (existingKeys.has(`${log.localDate}::${log.taskKey}`)) {
      conflicts += 1;
    }
  }

  return {
    data: validated.data,
    counts: {
      templates: validated.data.taskTemplates.length,
      dailyLogs: validated.data.dailyLogs.length,
      focusSessions: validated.data.focusSessions.length,
      projects: validated.data.projects.length,
      communicationLogs: validated.data.communicationLogs.length,
      resourceBookmarks: validated.data.resourceBookmarks.length,
    },
    conflictingDailyLogsCount: conflicts,
  };
}

export async function applyBackupImport(params: {
  ownerId: string;
  data: BackupExportData;
  mode: 'merge_keep_existing' | 'merge_overwrite_conflicts' | 'replace_all';
}): Promise<void> {
  const { ownerId, data, mode } = params;
  const db = getDb();

  if (mode === 'replace_all') {
    await clearOwnerLocalData(ownerId);
  }

  const nowIso = new Date().toISOString();
  const existingProfile = await db.profiles.get(ownerId);
  const baseProfile = existingProfile
    ? existingProfile
    : await ensureOwnerSeeded(ownerId, { seedDefaults: false });

  const profileExpectedRev = existingProfile ? existingProfile.revision : 0;
  const nextProfile: UserProfile = {
    ...data.profile,
    ownerId,
    revision: baseProfile.revision + 1,
    updatedAt: nowIso,
  };
  if (mode !== 'merge_keep_existing' || !existingProfile) {
    await db.profiles.put(nextProfile);
    await enqueueMutation({
      ownerId,
      entityType: 'profiles',
      entityId: ownerId,
      operation: 'upsert',
      expectedRevision: profileExpectedRev,
      payload: nextProfile as unknown as Record<string, unknown>,
    });
  }

  // Templates: remap IDs to valid deterministic/target UUIDs and preserve FK links
  const existingTemplates = await db.taskTemplates
    .where('ownerId')
    .equals(ownerId)
    .toArray();
  const existingTplByKeyAndDate = new Map(
    existingTemplates.map((t) => [`${t.stableTaskKey}::${t.effectiveFrom}`, t])
  );
  const templateIdMap = new Map<string, string>();

  for (const tpl of data.taskTemplates) {
    const matchKey = `${tpl.stableTaskKey}::${tpl.effectiveFrom}`;
    const existing = existingTplByKeyAndDate.get(matchKey);
    const targetId = existing
      ? existing.id
      : tpl.isCore
        ? deterministicUuid(`${ownerId}:tpl:${tpl.stableTaskKey}:v1:${tpl.effectiveFrom}`)
        : deterministicUuid(`${ownerId}:tpl:${tpl.id}`);
    templateIdMap.set(tpl.id, targetId);

    if (existing && mode === 'merge_keep_existing') {
      continue;
    }

    const expectedRevision = existing ? existing.revision : 0;
    const nextTpl: TaskTemplate = {
      ...tpl,
      id: targetId,
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.taskTemplates.put(nextTpl);
    await enqueueMutation({
      ownerId,
      entityType: 'task_templates',
      entityId: nextTpl.id,
      operation: 'upsert',
      expectedRevision,
      payload: nextTpl as unknown as Record<string, unknown>,
    });
  }

  const fallbackTplByKey = new Map(
    (await db.taskTemplates.where('ownerId').equals(ownerId).toArray()).map((t) => [
      t.stableTaskKey,
      t.id,
    ])
  );

  // Daily Logs deduplicated by (localDate, taskKey)
  const existingLogs = await db.dailyLogs
    .where('ownerId')
    .equals(ownerId)
    .toArray();
  const existingByKey = new Map(
    existingLogs.map((l) => [`${l.localDate}::${l.taskKey}`, l])
  );

  for (const log of data.dailyLogs) {
    const key = `${log.localDate}::${log.taskKey}`;
    const existing = existingByKey.get(key);
    if (existing && mode === 'merge_keep_existing') continue;

    const mappedTemplateId =
      templateIdMap.get(log.templateId) ??
      fallbackTplByKey.get(log.taskKey) ??
      deterministicUuid(`${ownerId}:tpl:${log.taskKey}:v1`);

    const record: DailyLog = {
      ...log,
      id: existing ? existing.id : deterministicUuid(`${ownerId}:log:${log.id}`),
      ownerId,
      templateId: mappedTemplateId,
      revision: existing ? existing.revision + 1 : 1,
      updatedAt: nowIso,
    };
    await db.dailyLogs.put(record);
    await enqueueMutation({
      ownerId,
      entityType: 'daily_logs',
      entityId: record.id,
      operation: 'upsert',
      expectedRevision: existing ? existing.revision : 0,
      payload: record as unknown as Record<string, unknown>,
    });
  }

  // Focus sessions
  for (const s of data.focusSessions) {
    const targetId =
      s.ownerId === ownerId ? s.id : deterministicUuid(`${ownerId}:focus:${s.id}`);
    const existing = await db.focusSessions.get(targetId);
    if (existing && existing.ownerId === ownerId && mode === 'merge_keep_existing') {
      continue;
    }
    const expectedRevision = existing ? existing.revision : 0;
    const next: FocusSession = {
      ...s,
      id: targetId,
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.focusSessions.put(next);
    await enqueueMutation({
      ownerId,
      entityType: 'focus_sessions',
      entityId: next.id,
      operation: 'upsert',
      expectedRevision,
      payload: next as unknown as Record<string, unknown>,
    });
  }

  // Projects, milestones, activity with consistent FK remapping
  const projectIdMap = new Map<string, string>();
  for (const p of data.projects) {
    const targetId =
      p.ownerId === ownerId ? p.id : deterministicUuid(`${ownerId}:proj:${p.id}`);
    projectIdMap.set(p.id, targetId);
    const existing = await db.projects.get(targetId);
    if (existing && existing.ownerId === ownerId && mode === 'merge_keep_existing') {
      continue;
    }
    const expectedRevision = existing ? existing.revision : 0;
    const next: Project = {
      ...p,
      id: targetId,
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.projects.put(next);
    await enqueueMutation({
      ownerId,
      entityType: 'projects',
      entityId: next.id,
      operation: 'upsert',
      expectedRevision,
      payload: next as unknown as Record<string, unknown>,
    });
  }

  const milestoneIdMap = new Map<string, string>();
  for (const m of data.projectMilestones) {
    const targetId =
      m.ownerId === ownerId ? m.id : deterministicUuid(`${ownerId}:ms:${m.id}`);
    milestoneIdMap.set(m.id, targetId);
    const existing = await db.projectMilestones.get(targetId);
    if (existing && existing.ownerId === ownerId && mode === 'merge_keep_existing') {
      continue;
    }
    const expectedRevision = existing ? existing.revision : 0;
    const next: ProjectMilestone = {
      ...m,
      id: targetId,
      projectId: projectIdMap.get(m.projectId) ?? m.projectId,
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.projectMilestones.put(next);
    await enqueueMutation({
      ownerId,
      entityType: 'project_milestones',
      entityId: next.id,
      operation: 'upsert',
      expectedRevision,
      payload: next as unknown as Record<string, unknown>,
    });
  }

  for (const a of data.projectActivity) {
    const targetId =
      a.ownerId === ownerId ? a.id : deterministicUuid(`${ownerId}:act:${a.id}`);
    const existing = await db.projectActivity.get(targetId);
    if (existing && existing.ownerId === ownerId && mode === 'merge_keep_existing') {
      continue;
    }
    const expectedRevision = existing ? existing.revision : 0;
    const next: ProjectActivity = {
      ...a,
      id: targetId,
      projectId: projectIdMap.get(a.projectId) ?? a.projectId,
      milestoneId: a.milestoneId
        ? (milestoneIdMap.get(a.milestoneId) ?? a.milestoneId)
        : null,
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.projectActivity.put(next);
    await enqueueMutation({
      ownerId,
      entityType: 'project_activity',
      entityId: next.id,
      operation: 'upsert',
      expectedRevision,
      payload: next as unknown as Record<string, unknown>,
    });
  }

  const existingComm = await db.communicationLogs
    .where('ownerId')
    .equals(ownerId)
    .toArray();
  const commByDate = new Map(existingComm.map((c) => [c.localDate, c]));
  for (const c of data.communicationLogs) {
    const existing = commByDate.get(c.localDate);
    if (existing && mode === 'merge_keep_existing') continue;
    const expectedRevision = existing ? existing.revision : 0;
    const next: CommunicationLog = {
      ...c,
      id: existing ? existing.id : deterministicUuid(`${ownerId}:comm:${c.id}`),
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.communicationLogs.put(next);
    await enqueueMutation({
      ownerId,
      entityType: 'communication_logs',
      entityId: next.id,
      operation: 'upsert',
      expectedRevision,
      payload: next as unknown as Record<string, unknown>,
    });
  }

  for (const b of data.resourceBookmarks) {
    const targetId =
      b.ownerId === ownerId ? b.id : deterministicUuid(`${ownerId}:bm:${b.id}`);
    const existing = await db.resourceBookmarks.get(targetId);
    if (existing && existing.ownerId === ownerId && mode === 'merge_keep_existing') {
      continue;
    }
    const expectedRevision = existing ? existing.revision : 0;
    const next: ResourceBookmark = {
      ...b,
      id: targetId,
      ownerId,
      revision: expectedRevision + 1,
      updatedAt: nowIso,
    };
    await db.resourceBookmarks.put(next);
    await enqueueMutation({
      ownerId,
      entityType: 'resource_bookmarks',
      entityId: next.id,
      operation: 'upsert',
      expectedRevision,
      payload: next as unknown as Record<string, unknown>,
    });
  }
}

export interface GuestMigrationPreview {
  hasGuestData: boolean;
  guestLogsCount: number;
  guestFocusCount: number;
  guestProjectsCount: number;
  guestCommCount: number;
  guestBookmarksCount: number;
  conflictingLogsCount: number;
}

export async function previewGuestMigration(
  cloudOwnerId: string
): Promise<GuestMigrationPreview> {
  const db = getDb();
  const [guestLogs, guestFocus, guestProjects, guestComm, guestBookmarks, cloudLogs] =
    await Promise.all([
      db.dailyLogs.where('ownerId').equals(GUEST_OWNER_ID).toArray(),
      db.focusSessions.where('ownerId').equals(GUEST_OWNER_ID).toArray(),
      db.projects.where('ownerId').equals(GUEST_OWNER_ID).toArray(),
      db.communicationLogs.where('ownerId').equals(GUEST_OWNER_ID).toArray(),
      db.resourceBookmarks.where('ownerId').equals(GUEST_OWNER_ID).toArray(),
      db.dailyLogs.where('ownerId').equals(cloudOwnerId).toArray(),
    ]);

  const cloudKeys = new Set(cloudLogs.map((l) => `${l.localDate}::${l.taskKey}`));
  let conflictingLogsCount = 0;
  for (const g of guestLogs) {
    if (cloudKeys.has(`${g.localDate}::${g.taskKey}`)) {
      conflictingLogsCount += 1;
    }
  }

  const hasGuestData =
    guestLogs.length > 0 ||
    guestFocus.length > 0 ||
    guestProjects.length > 0 ||
    guestComm.length > 0 ||
    guestBookmarks.length > 0;

  return {
    hasGuestData,
    guestLogsCount: guestLogs.length,
    guestFocusCount: guestFocus.length,
    guestProjectsCount: guestProjects.length,
    guestCommCount: guestComm.length,
    guestBookmarksCount: guestBookmarks.length,
    conflictingLogsCount,
  };
}

export async function migrateGuestToCloud(params: {
  cloudOwnerId: string;
  strategy: 'merge_keep_cloud' | 'merge_prefer_guest';
  clearGuestAfter?: boolean;
}): Promise<void> {
  const guestBackup = await exportOwnerJsonBackup(GUEST_OWNER_ID);
  await applyBackupImport({
    ownerId: params.cloudOwnerId,
    data: guestBackup,
    mode:
      params.strategy === 'merge_prefer_guest'
        ? 'merge_overwrite_conflicts'
        : 'merge_keep_existing',
  });
  if (params.clearGuestAfter) {
    await clearOwnerLocalData(GUEST_OWNER_ID);
    clearGuestInitializedFlag();
  }
}

export async function clearOwnerLocalData(ownerId: string): Promise<void> {
  const db = getDb();
  await Promise.all([
    db.profiles.where('ownerId').equals(ownerId).delete(),
    db.taskTemplates.where('ownerId').equals(ownerId).delete(),
    db.dailyLogs.where('ownerId').equals(ownerId).delete(),
    db.focusSessions.where('ownerId').equals(ownerId).delete(),
    db.projects.where('ownerId').equals(ownerId).delete(),
    db.projectMilestones.where('ownerId').equals(ownerId).delete(),
    db.projectActivity.where('ownerId').equals(ownerId).delete(),
    db.communicationLogs.where('ownerId').equals(ownerId).delete(),
    db.resourceBookmarks.where('ownerId').equals(ownerId).delete(),
    db.practiceOutcomes.where('ownerId').equals(ownerId).delete(),
    db.queuedMutations.where('ownerId').equals(ownerId).delete(),
    db.syncConflicts.where('ownerId').equals(ownerId).delete(),
  ]);
}
