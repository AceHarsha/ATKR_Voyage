import Dexie, { type Table } from 'dexie';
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
  SyncConflict,
  TaskTemplate,
  UserProfile,
} from '@/lib/types';

export const GUEST_OWNER_ID = 'guest-local';

export interface MetaRecord {
  key: string;
  value: unknown;
}

export class VoyageDatabase extends Dexie {
  profiles!: Table<UserProfile, string>;
  taskTemplates!: Table<TaskTemplate, string>;
  dailyLogs!: Table<DailyLog, string>;
  focusSessions!: Table<FocusSession, string>;
  projects!: Table<Project, string>;
  projectMilestones!: Table<ProjectMilestone, string>;
  projectActivity!: Table<ProjectActivity, string>;
  communicationLogs!: Table<CommunicationLog, string>;
  resourceBookmarks!: Table<ResourceBookmark, string>;
  practiceOutcomes!: Table<PracticeOutcome, string>;
  queuedMutations!: Table<QueuedMutation, number>;
  syncConflicts!: Table<SyncConflict, string>;
  meta!: Table<MetaRecord, string>;

  constructor() {
    super('atkr_voyage_db_v1');
    this.version(1).stores({
      profiles: 'ownerId',
      taskTemplates: 'id, ownerId, stableTaskKey, [ownerId+stableTaskKey]',
      dailyLogs:
        'id, ownerId, localDate, [ownerId+localDate], [ownerId+localDate+taskKey]',
      focusSessions: 'id, ownerId, localDate, status, [ownerId+localDate]',
      projects: 'id, ownerId, status',
      projectMilestones: 'id, ownerId, projectId',
      projectActivity: 'id, ownerId, projectId, localDate',
      communicationLogs: 'id, ownerId, localDate, [ownerId+localDate]',
      resourceBookmarks: 'id, ownerId, category, favorite',
      practiceOutcomes: 'id, ownerId, localDate, category',
      queuedMutations: '++id, ownerId, mutationId, [ownerId+entityType]',
      syncConflicts: 'id, ownerId, [ownerId+entityType+entityId]',
      meta: 'key',
    });
  }
}

let dbInstance: VoyageDatabase | null = null;

export function getDb(): VoyageDatabase {
  if (typeof window === 'undefined') {
    throw new Error('IndexedDB is only available in browser contexts');
  }
  if (!dbInstance) {
    dbInstance = new VoyageDatabase();
  }
  return dbInstance;
}
