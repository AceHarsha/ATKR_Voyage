import {
  addDaysToLocalDate,
  listLocalDatesInRange,
} from '@/lib/dates';
import {
  CORE_PROBLEM_TASK_KEYS,
  DEFAULT_TASKS,
} from '@/lib/seeds/tasks';
import type {
  DailyLog,
  FocusSession,
  Project,
  TaskTemplate,
  TemplateSnapshot,
} from '@/lib/types';

export interface DailyTaskEvaluation {
  template: TaskTemplate;
  log: DailyLog | null;
  completed: boolean;
  partialFraction: number;
}

export interface DailySummary {
  localDate: string;
  completedCoreCount: number;
  scheduledCoreCount: number;
  coreScore: number; // 0..100 unrounded
  coreScoreDisplay: number; // rounded integer for UI
  partialScore: number; // 0..100 unrounded
  optionalCompletedCount: number;
  optionalScheduledCount: number;
  actualProblemsCount: number;
  plannedProblemTarget: number;
  plannedMinutes: number;
  isQualifyingDay: boolean;
  isCustomizedDay: boolean;
  isPreOnboarding: boolean;
  isFuture: boolean;
  evaluations: DailyTaskEvaluation[];
}

export interface HeatmapBand {
  minExclusive: number | null;
  maxInclusive: number;
  label:
    | 'No tasks completed'
    | 'Started'
    | 'Building'
    | 'Progressing'
    | 'Almost there'
    | 'Complete';
  level: 0 | 1 | 2 | 3 | 4 | 5;
}

export function getHeatmapBand(score: number, scheduledCoreCount: number): HeatmapBand {
  if (scheduledCoreCount === 0 || score <= 0) {
    return {
      minExclusive: null,
      maxInclusive: 0,
      label: 'No tasks completed',
      level: 0,
    };
  }
  if (score >= 100) {
    return { minExclusive: 75, maxInclusive: 100, label: 'Complete', level: 5 };
  }
  if (score > 75) {
    return { minExclusive: 75, maxInclusive: 100, label: 'Almost there', level: 4 };
  }
  if (score > 50) {
    return { minExclusive: 50, maxInclusive: 75, label: 'Progressing', level: 3 };
  }
  if (score > 25) {
    return { minExclusive: 25, maxInclusive: 50, label: 'Building', level: 2 };
  }
  return { minExclusive: 0, maxInclusive: 25, label: 'Started', level: 1 };
}

export function toTemplateSnapshot(template: TaskTemplate): TemplateSnapshot {
  return {
    title: template.title,
    instruction: template.instruction,
    mode: template.mode,
    targetCount: template.targetCount,
    unit: template.unit,
    requirementSchema: template.requirementSchema,
    isCore: template.isCore,
    plannedMinutes: template.plannedMinutes,
    category: template.category,
  };
}

export function getEffectiveTemplatesForDate(
  templates: TaskTemplate[],
  localDate: string
): TaskTemplate[] {
  const byKey = new Map<string, TaskTemplate>();
  for (const tpl of templates) {
    if (!tpl.active) continue;
    if (tpl.effectiveFrom > localDate) continue;
    if (tpl.effectiveTo !== null && localDate >= tpl.effectiveTo) continue;

    const existing = byKey.get(tpl.stableTaskKey);
    if (!existing || tpl.effectiveFrom > existing.effectiveFrom) {
      byKey.set(tpl.stableTaskKey, tpl);
    }
  }
  return Array.from(byKey.values()).sort((a, b) => a.sortOrder - b.sortOrder);
}

export function isTaskComplete(
  template: Pick<TaskTemplate, 'mode' | 'targetCount' | 'requirementSchema'>,
  log: Pick<DailyLog, 'actualCount' | 'requirementState'> | null | undefined
): boolean {
  if (!log) return false;

  if (template.mode === 'counter') {
    return log.actualCount >= template.targetCount;
  }

  const allRequirementsMet = template.requirementSchema.every(
    (req) => Boolean(log.requirementState[req.id])
  );

  if (template.mode === 'checklist') {
    return template.requirementSchema.length > 0 && allRequirementsMet;
  }

  // composite: requires both count >= target AND all requirements checked
  return log.actualCount >= template.targetCount && allRequirementsMet;
}

export function getTaskPartialFraction(
  template: Pick<TaskTemplate, 'mode' | 'targetCount' | 'requirementSchema'>,
  log: Pick<DailyLog, 'actualCount' | 'requirementState'> | null | undefined
): number {
  if (!log) return 0;

  const countFrac = Math.min(
    log.actualCount / Math.max(template.targetCount, 1),
    1
  );
  const totalReqs = template.requirementSchema.length;
  const doneReqs = template.requirementSchema.filter(
    (req) => Boolean(log.requirementState[req.id])
  ).length;
  const reqFrac = totalReqs > 0 ? doneReqs / totalReqs : 1;

  if (template.mode === 'counter') return countFrac;
  if (template.mode === 'checklist') return totalReqs > 0 ? reqFrac : 0;
  return (countFrac + reqFrac) / 2;
}

function checkIsCustomizedCore(coreTemplates: TaskTemplate[]): boolean {
  if (coreTemplates.length !== DEFAULT_TASKS.length) return true;
  const defaultMap = new Map(DEFAULT_TASKS.map((t) => [t.id, t]));
  for (const tpl of coreTemplates) {
    const def = defaultMap.get(tpl.stableTaskKey);
    if (!def) return true;
    if (
      tpl.targetCount !== def.target ||
      tpl.requirementSchema.length !== def.requirements.length
    ) {
      return true;
    }
  }
  return false;
}

export function computeDailySummary(params: {
  localDate: string;
  templates: TaskTemplate[];
  logsForDate: DailyLog[];
  trackingStartDate: string;
  todayLocalDate: string;
}): DailySummary {
  const { localDate, templates, logsForDate, trackingStartDate, todayLocalDate } =
    params;

  const isPreOnboarding = localDate < trackingStartDate;
  const isFuture = localDate > todayLocalDate;

  const effectiveTemplates = getEffectiveTemplatesForDate(templates, localDate);
  const logByKey = new Map(logsForDate.map((l) => [l.taskKey, l]));

  const evaluations: DailyTaskEvaluation[] = effectiveTemplates.map((template) => {
    const log = logByKey.get(template.stableTaskKey) ?? null;
    const ruleSource = log ? log.templateSnapshot : template;
    return {
      template,
      log,
      completed: isTaskComplete(ruleSource, log),
      partialFraction: getTaskPartialFraction(ruleSource, log),
    };
  });

  const coreEvaluations = evaluations.filter((e) => e.template.isCore);
  const optionalEvaluations = evaluations.filter((e) => !e.template.isCore);

  const scheduledCoreCount = coreEvaluations.length;
  const completedCoreCount = coreEvaluations.filter((e) => e.completed).length;

  const coreScore =
    scheduledCoreCount > 0 ? (100 * completedCoreCount) / scheduledCoreCount : 0;
  const partialScore =
    scheduledCoreCount > 0
      ? (100 *
          coreEvaluations.reduce((sum, e) => sum + e.partialFraction, 0)) /
        scheduledCoreCount
      : 0;

  const optionalScheduledCount = optionalEvaluations.length;
  const optionalCompletedCount = optionalEvaluations.filter(
    (e) => e.completed
  ).length;

  // Count actual solved problems ONLY for the 6 core problem categories
  let actualProblemsCount = 0;
  for (const log of logsForDate) {
    if (CORE_PROBLEM_TASK_KEYS.has(log.taskKey)) {
      actualProblemsCount += Math.max(0, log.actualCount);
    }
  }

  let plannedProblemTarget = 0;
  let plannedMinutes = 0;
  for (const e of coreEvaluations) {
    plannedMinutes += e.template.plannedMinutes;
    if (CORE_PROBLEM_TASK_KEYS.has(e.template.stableTaskKey)) {
      plannedProblemTarget += e.template.targetCount;
    }
  }

  const isQualifyingDay =
    !isPreOnboarding &&
    !isFuture &&
    scheduledCoreCount > 0 &&
    completedCoreCount === scheduledCoreCount;

  return {
    localDate,
    completedCoreCount,
    scheduledCoreCount,
    coreScore,
    coreScoreDisplay: Math.round(coreScore),
    partialScore,
    optionalCompletedCount,
    optionalScheduledCount,
    actualProblemsCount,
    plannedProblemTarget,
    plannedMinutes,
    isQualifyingDay,
    isCustomizedDay: checkIsCustomizedCore(coreEvaluations.map((e) => e.template)),
    isPreOnboarding,
    isFuture,
    evaluations,
  };
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  qualifyingDaysCount: number;
  missedYesterday: boolean;
}

export function computeStreaks(params: {
  templates: TaskTemplate[];
  logs: DailyLog[];
  trackingStartDate: string;
  todayLocalDate: string;
}): StreakStats {
  const { templates, logs, trackingStartDate, todayLocalDate } = params;

  if (trackingStartDate > todayLocalDate) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      qualifyingDaysCount: 0,
      missedYesterday: false,
    };
  }

  const logsByDate = new Map<string, DailyLog[]>();
  for (const log of logs) {
    const arr = logsByDate.get(log.localDate) ?? [];
    arr.push(log);
    logsByDate.set(log.localDate, arr);
  }

  const dates = listLocalDatesInRange(trackingStartDate, todayLocalDate);
  const qualifyingByDate = new Map<string, boolean>();
  let longestStreak = 0;
  let running = 0;
  let qualifyingDaysCount = 0;

  for (const d of dates) {
    const summary = computeDailySummary({
      localDate: d,
      templates,
      logsForDate: logsByDate.get(d) ?? [],
      trackingStartDate,
      todayLocalDate,
    });
    qualifyingByDate.set(d, summary.isQualifyingDay);
    if (summary.isQualifyingDay) {
      qualifyingDaysCount += 1;
      running += 1;
      if (running > longestStreak) longestStreak = running;
    } else {
      running = 0;
    }
  }

  const yesterday = addDaysToLocalDate(todayLocalDate, -1);
  const todayQualifies = qualifyingByDate.get(todayLocalDate) ?? false;
  const yesterdayQualifies =
    yesterday >= trackingStartDate
      ? (qualifyingByDate.get(yesterday) ?? false)
      : false;

  let currentStreak = 0;
  let cursor = todayQualifies
    ? todayLocalDate
    : yesterdayQualifies
      ? yesterday
      : null;

  while (cursor && cursor >= trackingStartDate) {
    if (qualifyingByDate.get(cursor)) {
      currentStreak += 1;
      cursor = addDaysToLocalDate(cursor, -1);
    } else {
      break;
    }
  }

  const missedYesterday =
    yesterday >= trackingStartDate && !yesterdayQualifies;

  return {
    currentStreak,
    longestStreak,
    qualifyingDaysCount,
    missedYesterday,
  };
}

export type AnalyticsPeriod = '7d' | '30d' | 'month' | 'year';

export interface MilestoneItem {
  id: string;
  title: string;
  description: string;
  achieved: boolean;
}

export interface CategoryStat {
  taskKey: string;
  title: string;
  completedCount: number;
  scheduledCount: number;
  rate: number | null;
  actualCountSum: number;
}

export interface AnalyticsReport {
  period: AnalyticsPeriod;
  startDate: string;
  endDate: string;
  daysEvaluated: number;
  periodScore: number | null;
  completedCoreTasks: number;
  scheduledCoreTasks: number;
  remainingCoreTasks: number;
  actualProblemsTotal: number;
  cumulativeProblemsAllTime: number;
  optionalCompletedTotal: number;
  measuredFocusMinutes: number;
  dailySeries: Array<{
    localDate: string;
    score: number;
    actualProblems: number;
    completedTasks: number;
    scheduledTasks: number;
    isToday: boolean;
  }>;
  problemsByCategory: Array<{
    taskKey: string;
    label: string;
    count: number;
  }>;
  categoryRates: CategoryStat[];
  streaks: StreakStats;
  milestones: MilestoneItem[];
}

export function getPeriodBounds(
  period: AnalyticsPeriod,
  todayLocalDate: string,
  trackingStartDate: string
): { startDate: string; endDate: string } {
  const [year, month] = todayLocalDate.split('-').map(Number);
  let rawStart = todayLocalDate;

  if (period === '7d') {
    rawStart = addDaysToLocalDate(todayLocalDate, -6);
  } else if (period === '30d') {
    rawStart = addDaysToLocalDate(todayLocalDate, -29);
  } else if (period === 'month') {
    rawStart = `${year}-${String(month).padStart(2, '0')}-01`;
  } else {
    rawStart = `${year}-01-01`;
  }

  const startDate = rawStart > trackingStartDate ? rawStart : trackingStartDate;
  return { startDate, endDate: todayLocalDate };
}

export function computePeriodAnalytics(params: {
  period: AnalyticsPeriod;
  templates: TaskTemplate[];
  logs: DailyLog[];
  focusSessions: FocusSession[];
  projects: Project[];
  trackingStartDate: string;
  todayLocalDate: string;
}): AnalyticsReport {
  const {
    period,
    templates,
    logs,
    focusSessions,
    projects,
    trackingStartDate,
    todayLocalDate,
  } = params;

  const { startDate, endDate } = getPeriodBounds(
    period,
    todayLocalDate,
    trackingStartDate
  );

  const logsByDate = new Map<string, DailyLog[]>();
  let cumulativeProblemsAllTime = 0;
  let anyTaskCompletedAllTime = false;

  for (const log of logs) {
    const arr = logsByDate.get(log.localDate) ?? [];
    arr.push(log);
    logsByDate.set(log.localDate, arr);

    if (log.localDate <= todayLocalDate) {
      if (CORE_PROBLEM_TASK_KEYS.has(log.taskKey)) {
        cumulativeProblemsAllTime += Math.max(0, log.actualCount);
      }
      if (isTaskComplete(log.templateSnapshot, log)) {
        anyTaskCompletedAllTime = true;
      }
    }
  }

  const dates =
    startDate <= endDate ? listLocalDatesInRange(startDate, endDate) : [];

  let completedCoreTasks = 0;
  let scheduledCoreTasks = 0;
  let actualProblemsTotal = 0;
  let optionalCompletedTotal = 0;

  const categoryTotals = new Map<
    string,
    { title: string; completed: number; scheduled: number; actualSum: number }
  >();
  const problemsByCatMap = new Map<string, number>([
    ['programming', 0],
    ['mathematics', 0],
    ['computation', 0],
    ['quant', 0],
    ['varc', 0],
    ['lrdi', 0],
  ]);

  const dailySeries: AnalyticsReport['dailySeries'] = [];

  for (const d of dates) {
    const summary = computeDailySummary({
      localDate: d,
      templates,
      logsForDate: logsByDate.get(d) ?? [],
      trackingStartDate,
      todayLocalDate,
    });

    completedCoreTasks += summary.completedCoreCount;
    scheduledCoreTasks += summary.scheduledCoreCount;
    actualProblemsTotal += summary.actualProblemsCount;
    optionalCompletedTotal += summary.optionalCompletedCount;

    dailySeries.push({
      localDate: d,
      score: Math.round(summary.coreScore),
      actualProblems: summary.actualProblemsCount,
      completedTasks: summary.completedCoreCount,
      scheduledTasks: summary.scheduledCoreCount,
      isToday: d === todayLocalDate,
    });

    for (const ev of summary.evaluations) {
      if (!ev.template.isCore) continue;
      const existing = categoryTotals.get(ev.template.stableTaskKey) ?? {
        title: ev.template.title,
        completed: 0,
        scheduled: 0,
        actualSum: 0,
      };
      existing.scheduled += 1;
      if (ev.completed) existing.completed += 1;
      existing.actualSum += ev.log?.actualCount ?? 0;
      categoryTotals.set(ev.template.stableTaskKey, existing);

      if (CORE_PROBLEM_TASK_KEYS.has(ev.template.stableTaskKey) && ev.log) {
        problemsByCatMap.set(
          ev.template.stableTaskKey,
          (problemsByCatMap.get(ev.template.stableTaskKey) ?? 0) +
            Math.max(0, ev.log.actualCount)
        );
      }
    }
  }

  const periodScore =
    scheduledCoreTasks > 0
      ? (100 * completedCoreTasks) / scheduledCoreTasks
      : null;

  let measuredFocusSeconds = 0;
  for (const session of focusSessions) {
    if (session.localDate >= startDate && session.localDate <= endDate) {
      measuredFocusSeconds += Math.max(0, session.elapsedSeconds);
    }
  }

  const streaks = computeStreaks({
    templates,
    logs,
    trackingStartDate,
    todayLocalDate,
  });

  const problemLabels: Record<string, string> = {
    programming: 'Programming',
    mathematics: 'Mathematics',
    computation: 'Computation',
    quant: 'Quant',
    varc: 'VARC',
    lrdi: 'LRDI',
  };

  const problemsByCategory = Array.from(problemsByCatMap.entries()).map(
    ([taskKey, count]) => ({
      taskKey,
      label: problemLabels[taskKey] ?? taskKey,
      count,
    })
  );

  const categoryRates: CategoryStat[] = Array.from(categoryTotals.entries()).map(
    ([taskKey, info]) => ({
      taskKey,
      title: info.title,
      completedCount: info.completed,
      scheduledCount: info.scheduled,
      rate:
        info.scheduled > 0 ? (100 * info.completed) / info.scheduled : null,
      actualCountSum: info.actualSum,
    })
  );

  const hasCompletedProject = projects.some(
    (p) => !p.archivedAt && p.status === 'completed'
  );

  const milestones: MilestoneItem[] = [
    {
      id: 'first-task',
      title: 'First completed task',
      description: 'Complete at least one daily task.',
      achieved: anyTaskCompletedAllTime,
    },
    {
      id: 'first-perfect-day',
      title: 'First perfect day',
      description: 'Complete all 9 scheduled core tasks in one day.',
      achieved: streaks.qualifyingDaysCount >= 1,
    },
    {
      id: 'streak-7',
      title: '7 perfect days in a row',
      description: 'Maintain a 7-day consecutive perfect-day streak.',
      achieved: streaks.longestStreak >= 7,
    },
    {
      id: 'streak-30',
      title: '30 perfect days in a row',
      description: 'Maintain a 30-day consecutive perfect-day streak.',
      achieved: streaks.longestStreak >= 30,
    },
    {
      id: 'problems-100',
      title: '100 actual problems solved',
      description: 'Solve 100 cumulative core problems across categories.',
      achieved: cumulativeProblemsAllTime >= 100,
    },
    {
      id: 'first-project',
      title: 'First completed project',
      description: 'Mark a Project Lab project as completed.',
      achieved: hasCompletedProject,
    },
  ];

  return {
    period,
    startDate,
    endDate,
    daysEvaluated: dates.length,
    periodScore,
    completedCoreTasks,
    scheduledCoreTasks,
    remainingCoreTasks: Math.max(0, scheduledCoreTasks - completedCoreTasks),
    actualProblemsTotal,
    cumulativeProblemsAllTime,
    optionalCompletedTotal,
    measuredFocusMinutes: Math.round(measuredFocusSeconds / 60),
    dailySeries,
    problemsByCategory,
    categoryRates,
    streaks,
    milestones,
  };
}
