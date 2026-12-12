import { z } from 'zod';
import { isValidLocalDate, isValidTimeZone } from './dates';

export function isSafeHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export const safeHttpUrlSchema = z
  .string()
  .trim()
  .max(2048, 'URL must be at most 2048 characters')
  .refine(isSafeHttpUrl, {
    message: 'Only valid http:// or https:// URLs are allowed',
  });

export const optionalSafeHttpUrlSchema = z
  .union([safeHttpUrlSchema, z.literal(''), z.null()])
  .transform((val) => (val === '' || val === null ? null : val));

export const localDateSchema = z
  .string()
  .refine(isValidLocalDate, { message: 'Invalid local calendar date (YYYY-MM-DD)' });

export const taskModeSchema = z.enum(['counter', 'checklist', 'composite']);

export const taskCategorySchema = z.enum([
  'programming',
  'mathematics',
  'communication',
  'computation',
  'development',
  'fcc',
  'quant',
  'varc',
  'lrdi',
  'custom',
]);

export const resourceCategorySchema = z.enum([
  'programming',
  'mathematics',
  'communication',
  'computation',
  'development',
  'fcc',
  'quant',
  'varc',
  'lrdi',
  'exam_sources',
]);

export const skillLevelSchema = z.enum([
  'beginner',
  'intermediate',
  'advanced',
  'mixed',
]);

export const taskRequirementSchema = z.object({
  id: z.string().trim().min(1).max(64),
  label: z.string().trim().min(1).max(160),
});

export const templateSnapshotSchema = z.object({
  title: z.string().trim().min(1).max(120),
  instruction: z.string().trim().min(1).max(280),
  mode: taskModeSchema,
  targetCount: z.number().int().min(1).max(100),
  unit: z.string().trim().min(1).max(40),
  requirementSchema: z.array(taskRequirementSchema).max(10),
  isCore: z.boolean(),
  plannedMinutes: z.number().int().min(1).max(600),
  category: taskCategorySchema,
});

export const taskTemplateSchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  stableTaskKey: z.string().trim().min(1).max(64),
  category: taskCategorySchema,
  title: z.string().trim().min(1).max(120),
  instruction: z.string().trim().min(1).max(280),
  mode: taskModeSchema,
  targetCount: z.number().int().min(1).max(100),
  unit: z.string().trim().min(1).max(40),
  requirementSchema: z.array(taskRequirementSchema).max(10),
  isCore: z.boolean(),
  active: z.boolean(),
  effectiveFrom: localDateSchema,
  effectiveTo: localDateSchema.nullable(),
  plannedMinutes: z.number().int().min(1).max(600),
  resourceCategory: resourceCategorySchema,
  icon: z.string().trim().min(1).max(40),
  sortOrder: z.number().int().min(0).max(500),
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const dailyLogSchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  localDate: localDateSchema,
  taskKey: z.string().trim().min(1).max(64),
  templateId: z.string().min(1).max(128),
  templateSnapshot: templateSnapshotSchema,
  actualCount: z.number().int().min(0).max(500),
  requirementState: z.record(z.string(), z.boolean()),
  notes: z.string().max(4000),
  evidenceUrl: optionalSafeHttpUrlSchema,
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const focusSessionSchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  localDate: localDateSchema,
  taskKey: z.string().trim().max(64).nullable(),
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  elapsedSeconds: z.number().int().min(0).max(86400),
  plannedMinutes: z.number().int().min(1).max(240),
  status: z.enum(['running', 'paused', 'completed', 'ended']),
  lastResumedAt: z.string().nullable(),
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const projectSchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  title: z.string().trim().min(1, 'Project title is required').max(140),
  problemStatement: z.string().trim().max(2000),
  targetUsers: z.string().trim().max(500),
  description: z.string().trim().max(4000),
  status: z.enum(['planned', 'active', 'completed']),
  repositoryUrl: optionalSafeHttpUrlSchema,
  demoUrl: optionalSafeHttpUrlSchema,
  archivedAt: z.string().nullable(),
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const projectMilestoneSchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: z.string().min(1).max(128),
  projectId: z.string().min(1).max(128),
  title: z.string().trim().min(1).max(200),
  status: z.enum(['pending', 'completed']),
  completedAt: z.string().nullable(),
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const projectActivitySchema = z.object({
  id: z.string().min(1).max(128),
  ownerId: stringId(),
  projectId: stringId(),
  milestoneId: stringId().nullable(),
  localDate: localDateSchema,
  notes: z.string().trim().min(1, 'Activity note is required').max(2000),
  evidenceUrl: optionalSafeHttpUrlSchema,
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

function stringId() {
  return z.string().min(1).max(128);
}

export const selfAssessmentSchema = z.object({
  clarity: z.number().int().min(1).max(5),
  confidence: z.number().int().min(1).max(5),
  fluency: z.number().int().min(1).max(5),
  structure: z.number().int().min(1).max(5),
});

export const communicationLogSchema = z.object({
  id: stringId(),
  ownerId: stringId(),
  localDate: localDateSchema,
  topic: z.string().trim().min(1).max(280),
  videoUrl: optionalSafeHttpUrlSchema,
  selfAssessment: selfAssessmentSchema,
  notes: z.string().max(4000),
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const resourceBookmarkSchema = z.object({
  id: stringId(),
  ownerId: stringId(),
  seedResourceId: z.string().max(128).nullable(),
  title: z.string().trim().min(1, 'Title is required').max(140),
  url: safeHttpUrlSchema,
  category: resourceCategorySchema,
  level: skillLevelSchema,
  favorite: z.boolean(),
  notes: z.string().max(2000),
  archivedAt: z.string().nullable(),
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const userPreferencesSchema = z.object({
  language: z.enum(['java', 'python', 'both']),
  difficulty: skillLevelSchema,
  reminderEnabled: z.boolean(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/),
  reduceMotion: z.boolean(),
  focusWorkMinutes: z.number().int().min(5).max(120),
  focusBreakMinutes: z.number().int().min(1).max(60),
});

export const userProfileSchema = z.object({
  ownerId: stringId(),
  displayName: z.string().trim().min(1).max(80),
  timezone: z.string().refine(isValidTimeZone, { message: 'Invalid IANA timezone' }),
  theme: z.enum(['dark', 'light', 'system']),
  trackingStartDate: localDateSchema,
  preferences: userPreferencesSchema,
  revision: z.number().int().min(0),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const backupExportSchema = z.object({
  schemaVersion: z.literal(1),
  exportedAt: z.string(),
  profile: userProfileSchema,
  taskTemplates: z.array(taskTemplateSchema).max(500),
  dailyLogs: z.array(dailyLogSchema).max(20000),
  focusSessions: z.array(focusSessionSchema).max(10000),
  projects: z.array(projectSchema).max(500),
  projectMilestones: z.array(projectMilestoneSchema).max(5000),
  projectActivity: z.array(projectActivitySchema).max(10000),
  communicationLogs: z.array(communicationLogSchema).max(5000),
  resourceBookmarks: z.array(resourceBookmarkSchema).max(2000),
});

export type BackupExportData = z.infer<typeof backupExportSchema>;

/**
 * Escapes spreadsheet formula-injection leading characters (=, +, -, @, tab, CR)
 * and standard RFC 4180 CSV double quotes.
 */
export function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  const str = raw === null || raw === undefined ? '' : String(raw);
  const formulaSafe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(formulaSafe)) {
    return `"${formulaSafe.replace(/"/g, '""')}"`;
  }
  return formulaSafe;
}
