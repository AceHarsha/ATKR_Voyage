'use client';

import React, { useMemo, useState } from 'react';
import dynamic from 'next/dynamic';
import { Award, Download, FileSpreadsheet } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useVoyage } from '@/components/providers/VoyageProvider';
import {
  type AnalyticsPeriod,
  computePeriodAnalytics,
} from '@/features/task-engine/calculations';
import {
  DEFAULT_PROBLEM_TARGET,
  PROJECTION_30_DAY_PROBLEMS,
  PROJECTION_365_DAY_PROBLEMS,
} from '@/lib/seeds/tasks';
import {
  exportOwnerCsvLogs,
  exportOwnerJsonBackup,
} from '@/lib/storage/repository';

const LazyAnalyticsCharts = dynamic(
  () =>
    import('@/components/charts/AnalyticsCharts').then(
      (mod) => mod.AnalyticsCharts
    ),
  {
    ssr: false,
    loading: () => (
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        <div className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </div>
    ),
  }
);

const PERIOD_OPTIONS: Array<{ id: AnalyticsPeriod; label: string }> = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: 'month', label: 'This Month' },
  { id: 'year', label: 'This Year' },
];

function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function AnalyticsPage() {
  const { ready, ownerId, workspace, todayLocalDate } = useVoyage();
  const [period, setPeriod] = useState<AnalyticsPeriod>('7d');

  const report = useMemo(() => {
    if (!workspace) return null;
    return computePeriodAnalytics({
      period,
      templates: workspace.taskTemplates,
      logs: workspace.dailyLogs,
      focusSessions: workspace.focusSessions,
      projects: workspace.projects,
      trackingStartDate: workspace.profile.trackingStartDate,
      todayLocalDate,
    });
  }, [workspace, period, todayLocalDate]);

  if (!ready || !workspace || !report) {
    return (
      <AppShell title="Progress Analytics" subtitle="Loading local telemetry…">
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-24 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
          <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Computing Period Consistency &amp; Trends
            </h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Reading daily task logs, focus sessions, and streak history from your local workspace in Asia/Kolkata timezone…
            </p>
          </section>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
            <div className="h-72 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          </div>
        </div>
      </AppShell>
    );
  }

  const handleExportJson = async () => {
    const backup = await exportOwnerJsonBackup(ownerId);
    triggerDownload(
      `atkr-voyage-backup-${todayLocalDate}.json`,
      JSON.stringify(backup, null, 2),
      'application/json'
    );
  };

  const handleExportCsv = async () => {
    const csv = await exportOwnerCsvLogs(ownerId);
    triggerDownload(
      `atkr-voyage-logs-${todayLocalDate}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
  };

  return (
    <AppShell
      title="Progress Analytics"
      subtitle={`Real metrics from ${report.startDate} to ${report.endDate} (today in progress)`}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleExportCsv()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={() => void handleExportJson()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium"
          >
            <Download className="h-3.5 w-3.5" />
            <span>JSON</span>
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Period selector */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Analytics time range">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`min-h-[40px] rounded-xl px-4 text-xs font-semibold ${
                  period === opt.id
                    ? 'bg-[var(--color-primary-solid)] text-white'
                    : 'border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-[var(--text-secondary)] tabular-nums">
            Tracking started {workspace.profile.trackingStartDate} •{' '}
            {report.daysEvaluated} day{report.daysEvaluated === 1 ? '' : 's'} evaluated
          </p>
        </div>

        {/* KPI Cards */}
        <section
          aria-label="Analytics summary"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">
              Period Consistency
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums">
              {report.periodScore === null
                ? 'No data'
                : `${Math.round(report.periodScore)}%`}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              {report.completedCoreTasks} completed • {report.remainingCoreTasks}{' '}
              remaining
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">
              Actual Problems (Period)
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums">
              {report.actualProblemsTotal}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              All-time cumulative: {report.cumulativeProblemsAllTime}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">
              Measured Focus Time
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums">
              {report.measuredFocusMinutes} min
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              Optional tasks done: {report.optionalCompletedTotal}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <p className="text-xs text-[var(--text-secondary)]">
              Streaks (Current / Best)
            </p>
            <p className="mt-1.5 text-2xl font-bold tabular-nums">
              {report.streaks.currentStreak}d / {report.streaks.longestStreak}d
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
              {report.streaks.qualifyingDaysCount} perfect days total
            </p>
          </div>
        </section>

        {/* Full-Target Projections Note (clearly separated from actual solved counts) */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
          <span className="font-semibold text-[var(--text-primary)]">
            Full-target reference projections:
          </span>{' '}
          Completing all {DEFAULT_PROBLEM_TARGET} daily problems every day projects{' '}
          <span className="tabular-nums font-medium text-[var(--text-primary)]">
            {PROJECTION_30_DAY_PROBLEMS}
          </span>{' '}
          problems in 30 days and{' '}
          <span className="tabular-nums font-medium text-[var(--text-primary)]">
            {PROJECTION_365_DAY_PROBLEMS}
          </span>{' '}
          problems in 365 days. Your actual logged cumulative total is{' '}
          <span className="tabular-nums font-semibold text-[var(--color-primary)]">
            {report.cumulativeProblemsAllTime}
          </span>
          .
        </section>

        {/* Charts */}
        <LazyAnalyticsCharts
          dailySeries={report.dailySeries}
          problemsByCategory={report.problemsByCategory}
        />

        {/* Category-wise completion rates */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-sm font-semibold text-[var(--text-primary)]">
            Category Breakdown (Core 9 Tasks)
          </h2>
          {report.categoryRates.length === 0 ? (
            <p className="mt-3 text-xs text-[var(--text-secondary)]">
              No scheduled task days in this range yet.
            </p>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-[var(--text-secondary)]">
                    <th className="py-2 pr-3 font-medium">Task</th>
                    <th className="py-2 px-3 font-medium">Completed</th>
                    <th className="py-2 px-3 font-medium">Rate</th>
                    <th className="py-2 pl-3 font-medium text-right">
                      Actual Units Logged
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)]/60 tabular-nums">
                  {report.categoryRates.map((cat) => (
                    <tr key={cat.taskKey}>
                      <td className="py-2.5 pr-3 font-medium text-[var(--text-primary)]">
                        {cat.title}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)]">
                        {cat.completedCount}/{cat.scheduledCount} days
                      </td>
                      <td className="py-2.5 px-3">
                        {cat.rate === null
                          ? 'No data'
                          : `${Math.round(cat.rate)}%`}
                      </td>
                      <td className="py-2.5 pl-3 text-right font-medium text-[var(--text-primary)]">
                        {cat.actualCountSum}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Milestones */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--color-warning)]" />
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              Milestones
            </h2>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.milestones.map((m) => (
              <div
                key={m.id}
                className={`rounded-xl border p-3.5 ${
                  m.achieved
                    ? 'border-[var(--color-success)]/50 bg-[var(--color-success)]/10'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-[var(--text-primary)]">
                    {m.title}
                  </h3>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      m.achieved
                        ? 'bg-[var(--color-success)]/20 text-[var(--color-success)]'
                        : 'bg-[var(--bg-surface)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.achieved ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[var(--text-secondary)]">
                  {m.description}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
