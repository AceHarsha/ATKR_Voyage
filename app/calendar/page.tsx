'use client';

import React, { Suspense, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { TaskCard } from '@/components/tasks/TaskCard';
import { useVoyage } from '@/components/providers/VoyageProvider';
import {
  computeDailySummary,
  getHeatmapBand,
} from '@/features/task-engine/calculations';
import {
  addDaysToLocalDate,
  formatShortLocalDate,
  getMonthGridDates,
} from '@/lib/dates';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function CalendarContent() {
  const searchParams = useSearchParams();
  const {
    ready,
    workspace,
    todayLocalDate,
    incrementTask,
    setTaskCount,
    toggleRequirement,
    updateTaskMeta,
  } = useVoyage();

  const initialDate = searchParams.get('date');
  const [selectedDay, setSelectedDay] = useState<string | null>(initialDate);

  const [todayYear, todayMonth] = (todayLocalDate || '2026-01-01')
    .split('-')
    .map(Number);
  const [viewYearDraft, setViewYearDraft] = useState<number | null>(null);
  const [viewMonthDraft, setViewMonthDraft] = useState<number | null>(null);
  const viewYear = viewYearDraft ?? todayYear;
  const viewMonth = viewMonthDraft ?? todayMonth;

  const activeDay = selectedDay ?? todayLocalDate;

  const calendarData = useMemo(() => {
    if (!workspace || !todayLocalDate) return null;
    const grid = getMonthGridDates(viewYear, viewMonth);
    const logsByDate = new Map<string, typeof workspace.dailyLogs>();
    for (const log of workspace.dailyLogs) {
      const arr = logsByDate.get(log.localDate) ?? [];
      arr.push(log);
      logsByDate.set(log.localDate, arr);
    }

    const cellSummaries = grid.map((cell) => ({
      ...cell,
      summary: computeDailySummary({
        localDate: cell.localDate,
        templates: workspace.taskTemplates,
        logsForDate: logsByDate.get(cell.localDate) ?? [],
        trackingStartDate: workspace.profile.trackingStartDate,
        todayLocalDate,
      }),
    }));

    // 16-week contribution heatmap ending at current Sunday or today
    const heatmapStart = addDaysToLocalDate(todayLocalDate, -111);
    const heatmapDays = Array.from({ length: 112 }, (_, idx) => {
      const d = addDaysToLocalDate(heatmapStart, idx);
      return computeDailySummary({
        localDate: d,
        templates: workspace.taskTemplates,
        logsForDate: logsByDate.get(d) ?? [],
        trackingStartDate: workspace.profile.trackingStartDate,
        todayLocalDate,
      });
    });

    const selectedSummary = computeDailySummary({
      localDate: activeDay,
      templates: workspace.taskTemplates,
      logsForDate: logsByDate.get(activeDay) ?? [],
      trackingStartDate: workspace.profile.trackingStartDate,
      todayLocalDate,
    });

    return { cellSummaries, heatmapDays, selectedSummary };
  }, [workspace, viewYear, viewMonth, activeDay, todayLocalDate]);

  if (!ready || !workspace || !calendarData) {
    return (
      <AppShell title="Consistency Calendar">
        <div className="h-60 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const monthLabel = new Intl.DateTimeFormat('en-IN', {
    timeZone: 'UTC',
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(viewYear, viewMonth - 1, 1)));

  const stepMonth = (delta: number) => {
    const d = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    setViewYearDraft(d.getUTCFullYear());
    setViewMonthDraft(d.getUTCMonth() + 1);
  };

  const { cellSummaries, heatmapDays, selectedSummary } = calendarData;

  return (
    <AppShell
      title="Consistency Calendar"
      subtitle="Month grid, contribution heatmap, and clickable day history"
    >
      <div className="space-y-6">
        {/* Month Grid */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => stepMonth(-1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewYearDraft(null);
                  setViewMonthDraft(null);
                  setSelectedDay(todayLocalDate);
                }}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium"
              >
                Today
              </button>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => stepMonth(1)}
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-[var(--text-secondary)]">
            {WEEKDAYS.map((w) => (
              <div key={w} className="py-1">
                {w}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1.5">
            {cellSummaries.map(({ localDate, inCurrentMonth, summary }) => {
              const band = getHeatmapBand(
                summary.coreScore,
                summary.scheduledCoreCount
              );
              const isToday = localDate === todayLocalDate;
              const isSelected = localDate === activeDay;
              const dayNum = Number(localDate.split('-')[2]);

              return (
                <button
                  key={localDate}
                  type="button"
                  disabled={summary.isFuture}
                  onClick={() => setSelectedDay(localDate)}
                  aria-label={`${localDate}: ${
                    summary.isFuture
                      ? 'Future date'
                      : summary.isPreOnboarding
                        ? 'Before tracking started'
                        : `${summary.coreScoreDisplay}% (${band.label})`
                  }`}
                  className={`flex min-h-[54px] flex-col items-center justify-between rounded-xl border p-1.5 text-xs tabular-nums transition-colors ${
                    !inCurrentMonth ? 'opacity-45' : ''
                  } ${
                    isSelected
                      ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/40'
                      : isToday
                        ? 'border-[var(--color-primary)]/60'
                        : 'border-[var(--border-subtle)]'
                  } ${
                    summary.isFuture
                      ? 'cursor-not-allowed bg-transparent text-[var(--text-secondary)]'
                      : 'bg-[var(--bg-elevated)]/60 hover:border-[var(--color-primary)]'
                  }`}
                >
                  <span className="font-medium">
                    {dayNum}
                    {isToday && (
                      <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-[var(--color-primary)]" />
                    )}
                  </span>
                  {summary.isFuture ? (
                    <span className="text-[10px] text-[var(--text-secondary)]">
                      Future
                    </span>
                  ) : summary.isPreOnboarding ? (
                    <span className="text-[10px] text-[var(--text-secondary)]">
                      Pre
                    </span>
                  ) : (
                    <span
                      className="inline-block h-2.5 w-full rounded"
                      style={{ backgroundColor: `var(--heat-${band.level})` }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Contribution Heatmap + Legend */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                16-Week Contribution Heatmap
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Daily completion bands from tracking start ({workspace.profile.trackingStartDate})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--text-secondary)]">
              {[
                { lvl: 0, label: '0%' },
                { lvl: 1, label: '1-25%' },
                { lvl: 2, label: '26-50%' },
                { lvl: 3, label: '51-75%' },
                { lvl: 4, label: '76-99%' },
                { lvl: 5, label: '100%' },
              ].map((b) => (
                <span key={b.lvl} className="inline-flex items-center gap-1">
                  <span
                    className="inline-block h-3 w-3 rounded"
                    style={{ backgroundColor: `var(--heat-${b.lvl})` }}
                  />
                  {b.label}
                </span>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto pb-1">
            <div className="grid grid-flow-col grid-rows-7 gap-1 min-w-[460px]">
              {heatmapDays.map((d) => {
                const band = getHeatmapBand(d.coreScore, d.scheduledCoreCount);
                return (
                  <button
                    key={d.localDate}
                    type="button"
                    onClick={() => setSelectedDay(d.localDate)}
                    title={`${d.localDate}: ${
                      d.isPreOnboarding
                        ? 'Pre-onboarding'
                        : `${d.coreScoreDisplay}% — ${band.label}`
                    }`}
                    className="h-4 w-4 rounded-sm border border-[var(--border-subtle)]/50"
                    style={{
                      backgroundColor: d.isPreOnboarding
                        ? 'transparent'
                        : `var(--heat-${band.level})`,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </section>

        {/* Selected Day History Inspector & Editor */}
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Day Details: {formatShortLocalDate(activeDay)} ({activeDay})
              </h2>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                {selectedSummary.isPreOnboarding
                  ? 'Before onboarding start date (edits still allowed if backfilling).'
                  : `${selectedSummary.completedCoreCount}/${selectedSummary.scheduledCoreCount} core tasks • ${selectedSummary.coreScoreDisplay}% • ${selectedSummary.actualProblemsCount} actual problems`}
              </p>
            </div>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            {selectedSummary.evaluations.map((ev) => (
              <TaskCard
                key={ev.template.id}
                template={ev.template}
                log={ev.log}
                completed={ev.completed}
                partialFraction={ev.partialFraction}
                localDate={activeDay}
                disabled={selectedSummary.isFuture}
                onIncrement={(delta) =>
                  incrementTask(activeDay, ev.template, delta)
                }
                onSetCount={(count) =>
                  setTaskCount(activeDay, ev.template, count)
                }
                onToggleRequirement={(reqId) =>
                  toggleRequirement(activeDay, ev.template, reqId)
                }
                onSaveMeta={(notes, evidenceUrl) =>
                  updateTaskMeta(activeDay, ev.template, notes, evidenceUrl)
                }
              />
            ))}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Consistency Calendar">
          <div className="h-60 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </AppShell>
      }
    >
      <CalendarContent />
    </Suspense>
  );
}
