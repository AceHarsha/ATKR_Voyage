export type TaskMode = 'counter' | 'checklist' | 'composite';

export type TaskCategory =
  | 'programming'
  | 'mathematics'
  | 'communication'
  | 'computation'
  | 'development'
  | 'fcc'
  | 'quant'
  | 'varc'
  | 'lrdi'
  | 'custom';

export type ResourceCategory =
  | 'programming'
  | 'mathematics'
  | 'communication'
  | 'computation'
  | 'development'
  | 'fcc'
  | 'quant'
  | 'varc'
  | 'lrdi'
  | 'exam_sources';

export type SkillLevel = 'beginner' | 'intermediate' | 'advanced' | 'mixed';
export type ThemeMode = 'dark' | 'light' | 'system';
export type LanguagePreference = 'java' | 'python' | 'both';
export type SyncStatus =
  | 'local'
  | 'connecting'
  | 'syncing'
  | 'synced'
  | 'offline_pending'
  | 'conflict'
  | 'failed';

export interface TaskRequirement {
  id: string;
  label: string;
}

export interface TaskTemplate {
  id: string;
  ownerId: string;
  stableTaskKey: string;
  category: TaskCategory;
  title: string;
  instruction: string;
  mode: TaskMode;
  targetCount: number;
  unit: string;
  requirementSchema: TaskRequirement[];
  isCore: boolean;
  active: boolean;
  effectiveFrom: string; // YYYY-MM-DD local date
  effectiveTo: string | null; // exclusive YYYY-MM-DD or null
  plannedMinutes: number;
  resourceCategory: ResourceCategory;
  icon: string;
  sortOrder: number;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface TemplateSnapshot {
  title: string;
  instruction: string;
  mode: TaskMode;
  targetCount: number;
  unit: string;
  requirementSchema: TaskRequirement[];
  isCore: boolean;
  plannedMinutes: number;
  category: TaskCategory;
}

export interface DailyLog {
  id: string;
  ownerId: string;
  localDate: string; // YYYY-MM-DD
  taskKey: string;
  templateId: string;
  templateSnapshot: TemplateSnapshot;
  actualCount: number;
  requirementState: Record<string, boolean>;
  notes: string;
  evidenceUrl: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface FocusSession {
  id: string;
  ownerId: string;
  localDate: string;
  taskKey: string | null;
  startedAt: string; // ISO timestamptz
  endedAt: string | null;
  elapsedSeconds: number;
  plannedMinutes: number;
  status: 'running' | 'paused' | 'completed' | 'ended';
  lastResumedAt: string | null; // Client timestamp for accurate background resume
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export type ProjectStatus = 'planned' | 'active' | 'completed';

export interface Project {
  id: string;
  ownerId: string;
  title: string;
  problemStatement: string;
  targetUsers: string;
  description: string;
  status: ProjectStatus;
  repositoryUrl: string | null;
  demoUrl: string | null;
  archivedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectMilestone {
  id: string;
  ownerId: string;
  projectId: string;
  title: string;
  status: 'pending' | 'completed';
  completedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectActivity {
  id: string;
  ownerId: string;
  projectId: string;
  milestoneId: string | null;
  localDate: string;
  notes: string;
  evidenceUrl: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface SelfAssessment {
  clarity: number; // 1..5
  confidence: number; // 1..5
  fluency: number; // 1..5
  structure: number; // 1..5
}

export interface CommunicationLog {
  id: string;
  ownerId: string;
  localDate: string;
  topic: string;
  videoUrl: string | null;
  selfAssessment: SelfAssessment;
  notes: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface ResourceBookmark {
  id: string;
  ownerId: string;
  seedResourceId: string | null;
  title: string;
  url: string;
  category: ResourceCategory;
  level: SkillLevel;
  favorite: boolean;
  notes: string;
  archivedAt: string | null;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface PracticeOutcome {
  id: string;
  ownerId: string;
  localDate: string;
  category: ResourceCategory;
  title: string;
  url: string | null;
  outcome: 'solved' | 'revisit' | 'attempted';
  notes: string;
  createdAt: string;
}

export interface SeedResource {
  id: string;
  name: string;
  url: string;
  category: ResourceCategory;
  level: SkillLevel;
  access: 'free' | 'limited-free';
  description: string;
}

export interface UserPreferences {
  language: LanguagePreference;
  difficulty: SkillLevel;
  reminderEnabled: boolean;
  reminderTime: string; // HH:mm
  reduceMotion: boolean;
  focusWorkMinutes: number;
  focusBreakMinutes: number;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  timezone: string;
  theme: ThemeMode;
  trackingStartDate: string; // YYYY-MM-DD
  preferences: UserPreferences;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export type SyncEntityType =
  | 'profiles'
  | 'task_templates'
  | 'daily_logs'
  | 'focus_sessions'
  | 'projects'
  | 'project_milestones'
  | 'project_activity'
  | 'communication_logs'
  | 'resource_bookmarks';

export interface QueuedMutation {
  id?: number;
  ownerId: string;
  mutationId: string;
  entityType: SyncEntityType;
  entityId: string;
  operation: 'upsert' | 'delete';
  expectedRevision: number;
  payload: Record<string, unknown>;
  createdAt: string;
  attempts: number;
  lastError: string | null;
  nextRetryAt: string | null;
}

export interface SyncConflict {
  id: string;
  ownerId: string;
  mutationId: string;
  entityType: SyncEntityType;
  entityId: string;
  localPayload: Record<string, unknown>;
  serverRecord: Record<string, unknown>;
  serverRevision: number;
  createdAt: string;
}

export interface UndoEntry {
  id: string;
  label: string;
  previousLog: DailyLog | null;
  localDate: string;
  taskKey: string;
  createdAt: number;
}
