'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Flame,
  FolderGit2,
  Mic,
  Target,
  Timer,
  Trophy,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { VoyagerMascot } from '@/components/companion/VoyagerMascot';
import { TaskCard } from '@/components/tasks/TaskCard';
import { SyncStatusBadge } from '@/components/ui/StatusBadge';
import { useVoyage } from '@/components/providers/VoyageProvider';
import {
  computeDailySummary,
  computePeriodAnalytics,
  getHeatmapBand,
} from '@/features/task-engine/calculations';
import {
  formatShortLocalDate,
  getWeekDates,
} from '@/lib/dates';

export default function DashboardPage() {
  const {
    ready,
    isGuest,
    authUser,
    isOnline,
    syncStatus,
    syncError,
    lastSyncedAt,
    workspace,
    todayLocalDate,
    syncNow,
    incrementTask,
    setTaskCount,
    toggleRequirement,
  } = useVoyage();

  const data = useMemo(() => {
    if (!workspace) return null;
    const todayLogs = workspace.dailyLogs.filter(
      (l) => l.localDate === todayLocalDate
    );
    const todaySummary = computeDailySummary({
      localDate: todayLocalDate,
      templates: workspace.taskTemplates,
      logsForDate: todayLogs,
      trackingStartDate: workspace.profile.trackingStartDate,
      todayLocalDate,
    });

    const analytics7d = computePeriodAnalytics({
      period: '7d',
      templates: workspace.taskTemplates,
      logs: workspace.dailyLogs,
      focusSessions: workspace.focusSessions,
      projects: workspace.projects,
      trackingStartDate: workspace.profile.trackingStartDate,
      todayLocalDate,
    });

    const weekDates = getWeekDates(todayLocalDate);
    const weekPreviews = weekDates.map((d) => {
      const logsForD = workspace.dailyLogs.filter((l) => l.localDate === d);
      return computeDailySummary({
        localDate: d,
        templates: workspace.taskTemplates,
        logsForDate: logsForD,
        trackingStartDate: workspace.profile.trackingStartDate,
        todayLocalDate,
      });
    });

    const activeFocus = workspace.focusSessions.find(
      (s) => s.status === 'running' || s.status === 'paused'
    );

    return {
      todaySummary,
      analytics7d,
      weekPreviews,
      activeFocus,
    };
  }, [workspace, todayLocalDate]);

  if (!ready || !workspace || !data) {
    return (
      <AppShell title="Home" subtitle="Loading local workspace…">
        <div className="space-y-6">
          <section
            aria-label="Loading daily overview"
            className="grid gap-4 lg:grid-cols-3"
          >
            <div className="flex items-center gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
              <div className="h-24 w-24 shrink-0 animate-pulse rounded-full border-4 border-[var(--border-subtle)]" />
              <div className="min-w-0 flex-1 space-y-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Preparing Today&apos;s Core Mission
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Loading your 9 ATKR Voyage daily tasks, streak consistency, and focus telemetry from local storage…
                </p>
              </div>
            </div>
            <div className="h-36 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
          </section>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-28 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]"
              />
            ))}
          </div>
        </div>
      </AppShell>
    );
  }

  const { todaySummary, analytics7d, weekPreviews, activeFocus } = data;
  const ringRadius = 42;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset =
    ringCirc - (Math.min(100, todaySummary.coreScore) / 100) * ringCirc;

  const [fy, fm, fd] = todayLocalDate.split('-').map(Number);
  const formattedDate = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Date.UTC(fy || 2026, (fm || 1) - 1, fd || 1)));

  const coreEvaluations = todaySummary.evaluations.filter(
    (e) => e.template.isCore
  );

  return (
    <AppShell
      title={`Welcome, ${workspace.profile.displayName}`}
      subtitle={`${formattedDate} (${workspace.profile.timezone})`}
      actions={
        <Link
          href="/tasks"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
        >
          <span>Full Checklist</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <div className="space-y-6">
        {/* Hero Progress + Voyager Companion */}
        <section
          aria-label="Today overview"
          className="grid gap-4 lg:grid-cols-3"
        >
          <div className="flex items-center gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg
                className="h-24 w-24 -rotate-90"
                viewBox="0 0 100 100"
                aria-hidden="true"
              >
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  stroke="var(--border-subtle)"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="50"
                  cy="50"
                  r={ringRadius}
                  stroke={
                    todaySummary.coreScoreDisplay === 100
                      ? 'var(--color-success)'
                      : 'var(--color-primary)'
                  }
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringOffset}
                  fill="none"
                  className="transition-[stroke-dashoffset] duration-300"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center tabular-nums">
                <span
                  data-testid="today-score-percent"
                  className="text-lg font-bold text-[var(--text-primary)]"
                >
                  {todaySummary.coreScoreDisplay}%
                </span>
                <span className="text-[11px] text-[var(--text-secondary)]">
                  {todaySummary.completedCoreCount}/{todaySummary.scheduledCoreCount}
                </span>
              </div>
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Today&apos;s Core Mission
                </h2>
                {todaySummary.isCustomizedDay && (
                  <span className="rounded-full bg-[var(--color-warning)]/15 px-2 py-0.5 text-[11px] font-medium text-[var(--color-warning)]">
                    Customized Targets
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-[var(--text-secondary)] tabular-nums">
                <span className="font-semibold text-[var(--text-primary)]">
                  {todaySummary.actualProblemsCount}
                </span>{' '}
                / {todaySummary.plannedProblemTarget} problems solved today • Partial
                progress {Math.round(todaySummary.partialScore)}% • Budget{' '}
                {todaySummary.plannedMinutes} min
              </p>
              {todaySummary.optionalScheduledCount > 0 && (
                <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  Optional tasks: {todaySummary.optionalCompletedCount}/
                  {todaySummary.optionalScheduledCount} (tracked separately from core
                  score)
                </p>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <Link
                  href="/focus"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
                >
                  <Timer className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  {activeFocus ? 'Resume Focus Session' : 'Start Focus Timer'}
                </Link>
                <Link
                  href="/communication"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
                >
                  <Mic className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  Communication Lab
                </Link>
                <Link
                  href="/projects"
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
                >
                  <FolderGit2 className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                  Project Lab
                </Link>
              </div>
            </div>
          </div>

          <VoyagerMascot
            score={todaySummary.coreScore}
            missedYesterday={analytics7d.streaks.missedYesterday}
            reduceMotion={workspace.profile.preferences.reduceMotion}
          />
        </section>

        {/* Key Metrics */}
        <section
          aria-label="Consistency statistics"
          className="grid grid-cols-2 gap-3 lg:grid-cols-4"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Current Streak</span>
              <Flame className="h-4 w-4 text-[var(--color-warning)]" aria-hidden="true" />
            </div>
            <p
              data-testid="current-streak-value"
              className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]"
            >
              {analytics7d.streaks.currentStreak}d
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              All 9 core tasks required
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Best Streak</span>
              <Trophy className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {analytics7d.streaks.longestStreak}d
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {analytics7d.streaks.qualifyingDaysCount} perfect days total
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>Cumulative Solved</span>
              <Target className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
            </div>
            <p
              data-testid="cumulative-problems-value"
              className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]"
            >
              {analytics7d.cumulativeProblemsAllTime}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              Actual logged problems
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
            <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
              <span>7-Day Consistency</span>
              <CheckCircle2
                className="h-4 w-4 text-[var(--color-success)]"
                aria-hidden="true"
              />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {analytics7d.periodScore === null
                ? 'No data'
                : `${Math.round(analytics7d.periodScore)}%`}
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {analytics7d.completedCoreTasks}/{analytics7d.scheduledCoreTasks} tasks
            </p>
          </div>
        </section>

        {/* All 9 Core Task Cards */}
        <section aria-label="Daily core tasks">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              All 9 Daily Voyage Tasks
            </h2>
            <Link
              href="/tasks"
              className="text-xs font-medium text-[var(--color-primary)] hover:underline"
            >
              Add notes, history &amp; custom tasks →
            </Link>
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {coreEvaluations.map((ev) => (
              <TaskCard
                key={ev.template.id}
                template={ev.template}
                log={ev.log}
                completed={ev.completed}
                partialFraction={ev.partialFraction}
                localDate={todayLocalDate}
                compact
                onIncrement={(delta) =>
                  incrementTask(todayLocalDate, ev.template, delta)
                }
                onSetCount={(count) =>
                  setTaskCount(todayLocalDate, ev.template, count)
                }
                onToggleRequirement={(reqId) =>
                  toggleRequirement(todayLocalDate, ev.template, reqId)
                }
              />
            ))}
          </div>
        </section>

        {/* Week Calendar Preview & Focus Info */}
        <section
          aria-label="Weekly consistency preview"
          className="grid gap-4 lg:grid-cols-3"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-[var(--color-primary)]" />
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  This Week (Monday – Sunday)
                </h2>
              </div>
              <Link
                href="/calendar"
                className="text-xs font-medium text-[var(--color-primary)] hover:underline"
              >
                Open Calendar →
              </Link>
            </div>
            <div className="mt-4 grid grid-cols-7 gap-2">
              {weekPreviews.map((day) => {
                const band = getHeatmapBand(
                  day.coreScore,
                  day.scheduledCoreCount
                );
                const isToday = day.localDate === todayLocalDate;
                return (
                  <Link
                    key={day.localDate}
                    href={`/calendar?date=${day.localDate}`}
                    className={`flex flex-col items-center rounded-xl border p-2 text-center transition-colors ${
                      isToday
                        ? 'border-[var(--color-primary)] bg-[var(--bg-elevated)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60'
                    }`}
                  >
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {formatShortLocalDate(day.localDate)}
                    </span>
                    <span
                      className="mt-1.5 h-3.5 w-3.5 rounded"
                      style={{
                        backgroundColor: day.isFuture
                          ? 'transparent'
                          : `var(--heat-${band.level})`,
                        border: day.isFuture
                          ? '1px dashed var(--border-subtle)'
                          : 'none',
                      }}
                      title={
                        day.isFuture
                          ? 'Future date'
                          : day.isPreOnboarding
                            ? 'Before tracking started'
                            : `${day.coreScoreDisplay}% (${band.label})`
                      }
                    />
                    <span className="mt-1 text-[11px] font-medium tabular-nums text-[var(--text-primary)]">
                      {day.isFuture || day.isPreOnboarding
                        ? '—'
                        : `${day.coreScoreDisplay}%`}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-[var(--color-primary)]" />
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                Focus Mode &amp; Study Time
              </h2>
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
              {analytics7d.measuredFocusMinutes} min
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Measured elapsed focus time over the last 7 days (separate from{' '}
              {todaySummary.plannedMinutes} min daily target budget).
            </p>
            <Link
              href="/focus"
              className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--bg-elevated)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--color-primary)]"
            >
              {activeFocus ? 'Resume Active Timer' : 'Open Focus Mode (25/5)'}
            </Link>
          </div>
        </section>

        {/* Cloud Sync Status Strip */}
        <section
          aria-label="Cloud synchronization status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-5 py-3.5 text-xs"
        >
          <div className="flex flex-wrap items-center gap-3">
            <SyncStatusBadge
              status={syncStatus}
              isOnline={isOnline}
              queuedCount={workspace.queuedCount}
              isGuest={isGuest}
              onSyncClick={() => void syncNow()}
            />
            <span className="text-[var(--text-secondary)]">
              {isGuest
                ? 'Local IndexedDB persistence active. Sign in anytime to sync across laptop & phone.'
                : lastSyncedAt
                  ? `Signed in (${authUser?.email ?? 'account'}) • Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
                  : `Signed in (${authUser?.email ?? 'account'})`}
            </span>
            {syncError && (
              <span className="font-medium text-[var(--color-danger)]">
                {syncError}
              </span>
            )}
          </div>
          {isGuest ? (
            <Link
              href="/auth"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
            >
              Connect Cloud Sync →
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => void syncNow()}
              className="inline-flex min-h-[38px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
            >
              {syncStatus === 'failed' ? 'Retry Sync' : 'Sync Now'}
            </button>
          )}
        </section>
      </div>
    </AppShell>
  );
}
