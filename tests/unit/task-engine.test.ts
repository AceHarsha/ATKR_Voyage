import { describe, expect, it } from 'vitest';
import {
  computeDailySummary,
  computePeriodAnalytics,
  computeStreaks,
  getEffectiveTemplatesForDate,
  getHeatmapBand,
  isTaskComplete,
} from '@/features/task-engine/calculations';
import {
  addDaysToLocalDate,
  getLocalDateString,
  getMonthDays,
  getMonthGridDates,
  getWeekDates,
} from '@/lib/dates';
import {
  createSeedTaskTemplates,
  DEFAULT_PROBLEM_TARGET,
  DEFAULT_TIME_BUDGET_MINUTES,
  PROJECTION_30_DAY_PROBLEMS,
  PROJECTION_365_DAY_PROBLEMS,
} from '@/lib/seeds/tasks';
import type { DailyLog, TaskTemplate } from '@/lib/types';

const OWNER = 'guest-local';
const START = '2026-03-01';

function makeLog(
  templates: TaskTemplate[],
  localDate: string,
  taskKey: string,
  actualCount: number,
  requirementState: Record<string, boolean> = {}
): DailyLog {
  const tpl = templates.find((t) => t.stableTaskKey === taskKey)!;
  return {
    id: `${localDate}-${taskKey}`,
    ownerId: OWNER,
    localDate,
    taskKey,
    templateId: tpl.id,
    templateSnapshot: {
      title: tpl.title,
      instruction: tpl.instruction,
      mode: tpl.mode,
      targetCount: tpl.targetCount,
      unit: tpl.unit,
      requirementSchema: tpl.requirementSchema,
      isCore: tpl.isCore,
      plannedMinutes: tpl.plannedMinutes,
      category: tpl.category,
    },
    actualCount,
    requirementState,
    notes: '',
    evidenceUrl: null,
    revision: 1,
    createdAt: '2026-03-01T00:00:00Z',
    updatedAt: '2026-03-01T00:00:00Z',
  };
}

function makeAllNineCompletedLogs(
  templates: TaskTemplate[],
  localDate: string
): DailyLog[] {
  return [
    makeLog(templates, localDate, 'programming', 2),
    makeLog(templates, localDate, 'mathematics', 2),
    makeLog(templates, localDate, 'communication', 0, {
      recorded: true,
      posted: true,
    }),
    makeLog(templates, localDate, 'computation', 2, {
      system_explored: true,
    }),
    makeLog(templates, localDate, 'development', 0, {
      milestone_completed: true,
    }),
    makeLog(templates, localDate, 'fcc', 1),
    makeLog(templates, localDate, 'quant', 4),
    makeLog(templates, localDate, 'varc', 3),
    makeLog(templates, localDate, 'lrdi', 3),
  ];
}

describe('ATKR Voyage Task Engine & Date Rules', () => {
  it('preserves exact default problem targets (16), time budget (195m), projections, and valid UUID template IDs', () => {
    const templates = createSeedTaskTemplates(OWNER, START);
    const uuidRegex =
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
    for (const tpl of templates) {
      expect(tpl.id).toMatch(uuidRegex);
    }

    const summary = computeDailySummary({
      localDate: START,
      templates,
      logsForDate: [],
      trackingStartDate: START,
      todayLocalDate: START,
    });

    expect(summary.scheduledCoreCount).toBe(9);
    expect(summary.plannedProblemTarget).toBe(DEFAULT_PROBLEM_TARGET);
    expect(summary.plannedProblemTarget).toBe(16);
    expect(summary.plannedMinutes).toBe(DEFAULT_TIME_BUDGET_MINUTES);
    expect(summary.plannedMinutes).toBe(195);
    expect(PROJECTION_30_DAY_PROBLEMS).toBe(480);
    expect(PROJECTION_365_DAY_PROBLEMS).toBe(5840);
    expect(summary.completedCoreCount).toBe(0);
    expect(summary.actualProblemsCount).toBe(0);
    expect(summary.coreScore).toBe(0);
  });

  it('retains overachievement in actual problem total without inflating task completion score', () => {
    const templates = createSeedTaskTemplates(OWNER, START);
    const logs = [makeLog(templates, START, 'programming', 3)];
    const summary = computeDailySummary({
      localDate: START,
      templates,
      logsForDate: logs,
      trackingStartDate: START,
      todayLocalDate: START,
    });

    expect(summary.completedCoreCount).toBe(1);
    expect(summary.actualProblemsCount).toBe(3);
    expect(summary.coreScore).toBeCloseTo((100 * 1) / 9, 5);
    expect(summary.evaluations.find((e) => e.template.stableTaskKey === 'programming')?.partialFraction).toBe(1);
  });

  it('enforces composite rules for Communication and Computation', () => {
    const templates = createSeedTaskTemplates(OWNER, START);
    const commTpl = templates.find((t) => t.stableTaskKey === 'communication')!;
    const compTpl = templates.find((t) => t.stableTaskKey === 'computation')!;

    expect(isTaskComplete(commTpl, makeLog(templates, START, 'communication', 0, { recorded: true, posted: false }))).toBe(false);
    expect(isTaskComplete(commTpl, makeLog(templates, START, 'communication', 0, { recorded: true, posted: true }))).toBe(true);

    expect(isTaskComplete(compTpl, makeLog(templates, START, 'computation', 2, { system_explored: false }))).toBe(false);
    expect(isTaskComplete(compTpl, makeLog(templates, START, 'computation', 1, { system_explored: true }))).toBe(false);
    expect(isTaskComplete(compTpl, makeLog(templates, START, 'computation', 2, { system_explored: true }))).toBe(true);
  });

  it('credits all 9 tasks complete as 100% and 1 qualifying day, excluding non-problem tasks from problem sum', () => {
    const templates = createSeedTaskTemplates(OWNER, START);
    const logs = makeAllNineCompletedLogs(templates, START);
    const summary = computeDailySummary({
      localDate: START,
      templates,
      logsForDate: logs,
      trackingStartDate: START,
      todayLocalDate: START,
    });

    expect(summary.completedCoreCount).toBe(9);
    expect(summary.coreScore).toBe(100);
    expect(summary.isQualifyingDay).toBe(true);
    expect(summary.actualProblemsCount).toBe(16);
  });

  it('computes Asia/Kolkata local dates, midnight boundary, leap years, and Monday-first weeks', () => {
    // 2026-03-31 18:45 UTC = 2026-04-01 00:15 IST (next month & next day!)
    const utcMoment = new Date('2026-03-31T18:45:00Z');
    expect(getLocalDateString(utcMoment, 'UTC')).toBe('2026-03-31');
    expect(getLocalDateString(utcMoment, 'Asia/Kolkata')).toBe('2026-04-01');

    // Year boundary in IST: 2025-12-31 18:35 UTC = 2026-01-01 00:05 IST
    expect(
      getLocalDateString(new Date('2025-12-31T18:35:00Z'), 'Asia/Kolkata')
    ).toBe('2026-01-01');
    expect(
      getLocalDateString(new Date('2025-12-31T18:25:00Z'), 'Asia/Kolkata')
    ).toBe('2025-12-31');

    // Leap year February 2024 has 29 days; 2026 has 28 days
    const feb2024 = getMonthDays(2024, 2);
    expect(feb2024).toHaveLength(29);
    expect(feb2024[28]).toBe('2024-02-29');
    expect(addDaysToLocalDate('2024-02-28', 1)).toBe('2024-02-29');
    expect(addDaysToLocalDate('2024-02-29', 1)).toBe('2024-03-01');

    expect(getMonthDays(2026, 2)).toHaveLength(28);
    expect(getMonthGridDates(2026, 3).length % 7).toBe(0);

    // Week starts on Monday
    const week = getWeekDates('2026-04-01'); // Wednesday
    expect(week[0]).toBe('2026-03-30');
    expect(week[6]).toBe('2026-04-05');
  });

  it('breaks streak on missed days and ignores future/pre-onboarding days in period scores', () => {
    const templates = createSeedTaskTemplates(OWNER, '2026-03-01');
    // Day 1 & Day 2 perfect, Day 3 missed, Day 4 (today) incomplete
    const logs = [
      ...makeAllNineCompletedLogs(templates, '2026-03-01'),
      ...makeAllNineCompletedLogs(templates, '2026-03-02'),
      makeLog(templates, '2026-03-04', 'programming', 2),
    ];

    const streaks = computeStreaks({
      templates,
      logs,
      trackingStartDate: '2026-03-01',
      todayLocalDate: '2026-03-04',
    });

    expect(streaks.longestStreak).toBe(2);
    expect(streaks.currentStreak).toBe(0);
    expect(streaks.missedYesterday).toBe(true);

    // If yesterday (2026-03-03) WAS perfect and today is still in progress:
    const logsActiveStreak = [
      ...logs,
      ...makeAllNineCompletedLogs(templates, '2026-03-03'),
    ];
    const activeStreaks = computeStreaks({
      templates,
      logs: logsActiveStreak,
      trackingStartDate: '2026-03-01',
      todayLocalDate: '2026-03-04',
    });
    expect(activeStreaks.currentStreak).toBe(3);

    // Empty history with future tracking start returns null periodScore (no NaN)
    const emptyAnalytics = computePeriodAnalytics({
      period: '7d',
      templates,
      logs: [],
      focusSessions: [],
      projects: [],
      trackingStartDate: '2026-03-10',
      todayLocalDate: '2026-03-04',
    });
    expect(emptyAnalytics.periodScore).toBeNull();
    expect(Number.isNaN(emptyAnalytics.actualProblemsTotal)).toBe(false);
  });

  it('keeps optional tasks separate and preserves historical targets on future template edits', () => {
    const baseTemplates = createSeedTaskTemplates(OWNER, '2026-03-01');
    const customTask: TaskTemplate = {
      ...baseTemplates[0],
      id: 'custom-1',
      stableTaskKey: 'custom_reading',
      category: 'custom',
      title: 'Extra Reading',
      isCore: false,
      effectiveFrom: '2026-03-01',
      effectiveTo: null,
      sortOrder: 10,
    };

    // Edit programming target to 4 starting 2026-03-05
    const oldProg = baseTemplates[0];
    const closedOldProg: TaskTemplate = { ...oldProg, effectiveTo: '2026-03-05' };
    const newProg: TaskTemplate = {
      ...oldProg,
      id: 'prog-v2',
      targetCount: 4,
      effectiveFrom: '2026-03-05',
      effectiveTo: null,
    };

    const allTemplates = [closedOldProg, newProg, ...baseTemplates.slice(1), customTask];

    expect(
      getEffectiveTemplatesForDate(allTemplates, '2026-03-04').find(
        (t) => t.stableTaskKey === 'programming'
      )?.targetCount
    ).toBe(2);
    expect(
      getEffectiveTemplatesForDate(allTemplates, '2026-03-05').find(
        (t) => t.stableTaskKey === 'programming'
      )?.targetCount
    ).toBe(4);

    // Optional task completed does NOT inflate core 9 score
    const summary = computeDailySummary({
      localDate: '2026-03-04',
      templates: allTemplates,
      logsForDate: [makeLog(allTemplates, '2026-03-04', 'custom_reading', 2)],
      trackingStartDate: '2026-03-01',
      todayLocalDate: '2026-03-04',
    });
    expect(summary.completedCoreCount).toBe(0);
    expect(summary.scheduledCoreCount).toBe(9);
    expect(summary.optionalCompletedCount).toBe(1);
    expect(summary.isCustomizedDay).toBe(false);

    const day5Summary = computeDailySummary({
      localDate: '2026-03-05',
      templates: allTemplates,
      logsForDate: [],
      trackingStartDate: '2026-03-01',
      todayLocalDate: '2026-03-05',
    });
    expect(day5Summary.isCustomizedDay).toBe(true);
  });

  it('classifies heatmap bands accurately', () => {
    expect(getHeatmapBand(0, 9).label).toBe('No tasks completed');
    expect(getHeatmapBand(12, 9).label).toBe('Started');
    expect(getHeatmapBand(35, 9).label).toBe('Building');
    expect(getHeatmapBand(66, 9).label).toBe('Progressing');
    expect(getHeatmapBand(89, 9).label).toBe('Almost there');
    expect(getHeatmapBand(100, 9).label).toBe('Complete');
  });
});
