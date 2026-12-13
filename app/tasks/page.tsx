'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Plus,
  Redo2,
  RotateCcw,
  Undo2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { TaskCard } from '@/components/tasks/TaskCard';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { computeDailySummary } from '@/features/task-engine/calculations';
import {
  addDaysToLocalDate,
  formatShortLocalDate,
} from '@/lib/dates';
import { TASK_GROUPS } from '@/lib/seeds/tasks';
import type { TaskMode, TaskTemplate } from '@/lib/types';

type TaskFilter = 'all' | 'pending' | 'completed';

export default function TasksPage() {
  const {
    ready,
    workspace,
    todayLocalDate,
    undoStack,
    redoStack,
    incrementTask,
    setTaskCount,
    toggleRequirement,
    updateTaskMeta,
    undoLastTaskAction,
    redoLastTaskAction,
    resetDay,
    editFutureTarget,
    addOptionalTask,
    removeOptionalTask,
  } = useVoyage();

  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const activeDate = selectedDate ?? todayLocalDate;
  const [filter, setFilter] = useState<TaskFilter>('all');

  // Modals
  const [showAddOptional, setShowAddOptional] = useState(false);
  const [optTitle, setOptTitle] = useState('');
  const [optInstruction, setOptInstruction] = useState('');
  const [optMode, setOptMode] = useState<TaskMode>('counter');
  const [optTarget, setOptTarget] = useState('1');
  const [optUnit, setOptUnit] = useState('items');
  const [optMinutes, setOptMinutes] = useState('15');

  const [targetModalTpl, setTargetModalTpl] = useState<TaskTemplate | null>(null);
  const [targetCountDraft, setTargetCountDraft] = useState('2');
  const [targetMinutesDraft, setTargetMinutesDraft] = useState('30');
  const [targetInstrDraft, setTargetInstrDraft] = useState('');
  const [targetEffectiveFrom, setTargetEffectiveFrom] = useState('');
  const [targetError, setTargetError] = useState<string | null>(null);

  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const summary = useMemo(() => {
    if (!workspace || !todayLocalDate) return null;
    const logsForDate = workspace.dailyLogs.filter(
      (l) => l.localDate === activeDate
    );
    return computeDailySummary({
      localDate: activeDate,
      templates: workspace.taskTemplates,
      logsForDate,
      trackingStartDate: workspace.profile.trackingStartDate,
      todayLocalDate,
    });
  }, [workspace, activeDate, todayLocalDate]);

  if (!ready || !workspace || !summary) {
    return (
      <AppShell title="Daily Mission">
        <div className="h-40 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const isFutureDate = activeDate > todayLocalDate;
  const evalByKey = new Map(
    summary.evaluations.map((e) => [e.template.stableTaskKey, e])
  );
  const optionalEvaluations = summary.evaluations.filter(
    (e) => !e.template.isCore
  );

  const passesFilter = (completed: boolean) => {
    if (filter === 'pending') return !completed;
    if (filter === 'completed') return completed;
    return true;
  };

  const recentDates = Array.from({ length: 7 }, (_, i) =>
    addDaysToLocalDate(todayLocalDate, -i)
  );

  const handleOpenTargetModal = (tpl: TaskTemplate) => {
    setTargetModalTpl(tpl);
    setTargetCountDraft(String(tpl.targetCount));
    setTargetMinutesDraft(String(tpl.plannedMinutes));
    setTargetInstrDraft(tpl.instruction);
    setTargetEffectiveFrom(addDaysToLocalDate(todayLocalDate, 1));
    setTargetError(null);
  };

  const handleSaveFutureTarget = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetModalTpl) return;
    if (targetEffectiveFrom <= todayLocalDate) {
      setTargetError('Effective date must be tomorrow or a future date.');
      return;
    }
    await editFutureTarget({
      stableTaskKey: targetModalTpl.stableTaskKey,
      effectiveFrom: targetEffectiveFrom,
      targetCount: Math.max(1, Number.parseInt(targetCountDraft, 10) || 1),
      plannedMinutes: Math.max(1, Number.parseInt(targetMinutesDraft, 10) || 15),
      instruction: targetInstrDraft,
    });
    setTargetModalTpl(null);
  };

  const handleCreateOptional = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!optTitle.trim()) return;
    await addOptionalTask({
      title: optTitle,
      instruction: optInstruction,
      mode: optMode,
      targetCount: Math.max(1, Number.parseInt(optTarget, 10) || 1),
      unit: optUnit,
      plannedMinutes: Math.max(1, Number.parseInt(optMinutes, 10) || 15),
    });
    setOptTitle('');
    setOptInstruction('');
    setShowAddOptional(false);
  };

  return (
    <AppShell
      title="Daily Mission"
      subtitle="All 9 core ATKR Voyage tasks plus optional study goals"
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={() => void undoLastTaskAction()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span>Undo</span>
          </button>
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={() => void redoLastTaskAction()}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
            <span>Redo</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddOptional(true)}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Task</span>
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Date navigation & Score strip */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-label="Previous day"
                onClick={() =>
                  setSelectedDate(addDaysToLocalDate(activeDate, -1))
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <label className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                <Calendar className="h-4 w-4 text-[var(--color-primary)]" />
                <span className="sr-only">Select local calendar date</span>
                <input
                  type="date"
                  value={activeDate}
                  max={todayLocalDate}
                  onChange={(e) => {
                    if (e.target.value) setSelectedDate(e.target.value);
                  }}
                  className="bg-transparent text-sm font-medium text-[var(--text-primary)]"
                />
              </label>
              <button
                type="button"
                aria-label="Next day"
                disabled={activeDate >= todayLocalDate}
                onClick={() =>
                  setSelectedDate(addDaysToLocalDate(activeDate, 1))
                }
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
              {activeDate !== todayLocalDate && (
                <button
                  type="button"
                  onClick={() => setSelectedDate(todayLocalDate)}
                  className="min-h-[44px] rounded-xl border border-[var(--color-primary)]/40 px-3 text-xs font-semibold text-[var(--color-primary)]"
                >
                  Jump to Today
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 tabular-nums">
              <div className="text-right">
                <p className="text-sm font-semibold text-[var(--text-primary)]">
                  {summary.completedCoreCount}/{summary.scheduledCoreCount} Core (
                  {summary.coreScoreDisplay}%)
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {summary.actualProblemsCount}/{summary.plannedProblemTarget}{' '}
                  problems • {summary.plannedMinutes} min budget
                </p>
              </div>
              <button
                type="button"
                disabled={isFutureDate}
                onClick={() => setConfirmResetOpen(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--color-danger)] hover:text-[var(--color-danger)] disabled:opacity-40"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset Day
              </button>
            </div>
          </div>

          {isFutureDate && (
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-3 text-xs text-[var(--color-warning)]">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Future dates cannot be marked complete. Select today or a past date.
            </div>
          )}

          {/* Filter pills + quick history */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-3">
            <div className="flex items-center gap-1.5" role="group" aria-label="Task filter">
              {(['all', 'pending', 'completed'] as TaskFilter[]).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-medium capitalize ${
                    filter === f
                      ? 'bg-[var(--color-primary-solid)] text-white'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--text-secondary)]">Recent:</span>
              {recentDates.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`min-h-[34px] rounded-lg px-2.5 text-xs tabular-nums ${
                    d === activeDate
                      ? 'bg-[var(--color-primary)]/15 font-semibold text-[var(--color-primary)]'
                      : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                  }`}
                >
                  {d === todayLocalDate ? 'Today' : formatShortLocalDate(d)}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* Grouped Core Tasks */}
        {TASK_GROUPS.map((group) => {
          const groupEvals = group.tasks
            .map((key) => evalByKey.get(key))
            .filter((ev): ev is NonNullable<typeof ev> => Boolean(ev))
            .filter((ev) => passesFilter(ev.completed));

          if (groupEvals.length === 0) return null;

          return (
            <section key={group.name} className="space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {group.name}
                </h2>
                {group.note && (
                  <span className="text-xs text-[var(--text-secondary)]">
                    {group.note}
                  </span>
                )}
              </div>
              <div className="grid gap-3 lg:grid-cols-2">
                {groupEvals.map((ev) => (
                  <TaskCard
                    key={ev.template.id}
                    template={ev.template}
                    log={ev.log}
                    completed={ev.completed}
                    partialFraction={ev.partialFraction}
                    localDate={activeDate}
                    disabled={isFutureDate}
                    onIncrement={(delta) =>
                      incrementTask(activeDate, ev.template, delta)
                    }
                    onSetCount={(count) =>
                      setTaskCount(activeDate, ev.template, count)
                    }
                    onToggleRequirement={(reqId) =>
                      toggleRequirement(activeDate, ev.template, reqId)
                    }
                    onSaveMeta={(notes, evidenceUrl) =>
                      updateTaskMeta(activeDate, ev.template, notes, evidenceUrl)
                    }
                    onEditFutureTarget={() => handleOpenTargetModal(ev.template)}
                  />
                ))}
              </div>
            </section>
          );
        })}

        {/* Optional Custom Tasks */}
        {optionalEvaluations.filter((ev) => passesFilter(ev.completed)).length >
          0 && (
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[var(--color-primary)]">
                Optional Custom Tasks
              </h2>
              <span className="text-xs text-[var(--text-secondary)] tabular-nums">
                {summary.optionalCompletedCount}/{summary.optionalScheduledCount}{' '}
                complete (separate from core 9 consistency score)
              </span>
            </div>
            <div className="grid gap-3 lg:grid-cols-2">
              {optionalEvaluations
                .filter((ev) => passesFilter(ev.completed))
                .map((ev) => (
                  <TaskCard
                    key={ev.template.id}
                    template={ev.template}
                    log={ev.log}
                    completed={ev.completed}
                    partialFraction={ev.partialFraction}
                    localDate={activeDate}
                    disabled={isFutureDate}
                    onIncrement={(delta) =>
                      incrementTask(activeDate, ev.template, delta)
                    }
                    onSetCount={(count) =>
                      setTaskCount(activeDate, ev.template, count)
                    }
                    onToggleRequirement={(reqId) =>
                      toggleRequirement(activeDate, ev.template, reqId)
                    }
                    onSaveMeta={(notes, evidenceUrl) =>
                      updateTaskMeta(activeDate, ev.template, notes, evidenceUrl)
                    }
                    onArchiveOptional={() => removeOptionalTask(ev.template.id)}
                  />
                ))}
            </div>
          </section>
        )}
      </div>

      {/* Add Optional Task Modal */}
      {showAddOptional && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-optional-title"
        >
          <form
            onSubmit={handleCreateOptional}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 id="add-optional-title" className="text-base font-semibold">
                Add Optional Task
              </h2>
              <button
                type="button"
                onClick={() => setShowAddOptional(false)}
                aria-label="Close"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Optional tasks use a separate metric and never distort your core
              9-task consistency score.
            </p>
            <div>
              <label htmlFor="opt-title" className="block text-xs font-medium">
                Task title
              </label>
              <input
                id="opt-title"
                required
                value={optTitle}
                onChange={(e) => setOptTitle(e.target.value)}
                placeholder="e.g., System Design Reading"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="opt-instr" className="block text-xs font-medium">
                Instruction
              </label>
              <input
                id="opt-instr"
                value={optInstruction}
                onChange={(e) => setOptInstruction(e.target.value)}
                placeholder="e.g., Read 1 chapter and summarize"
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label htmlFor="opt-mode" className="block text-xs font-medium">
                  Mode
                </label>
                <select
                  id="opt-mode"
                  value={optMode}
                  onChange={(e) => setOptMode(e.target.value as TaskMode)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2 py-2 text-sm"
                >
                  <option value="counter">Counter</option>
                  <option value="checklist">Checklist</option>
                </select>
              </div>
              <div>
                <label htmlFor="opt-target" className="block text-xs font-medium">
                  Target
                </label>
                <input
                  id="opt-target"
                  type="number"
                  min={1}
                  max={100}
                  value={optTarget}
                  onChange={(e) => setOptTarget(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label htmlFor="opt-unit" className="block text-xs font-medium">
                  Unit
                </label>
                <input
                  id="opt-unit"
                  value={optUnit}
                  onChange={(e) => setOptUnit(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
            </div>
            <div>
              <label htmlFor="opt-mins" className="block text-xs font-medium">
                Planned minutes
              </label>
              <input
                id="opt-mins"
                type="number"
                min={1}
                max={300}
                value={optMinutes}
                onChange={(e) => setOptMinutes(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddOptional(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Create Optional Task
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Future Target Modal */}
      {targetModalTpl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="future-target-title"
        >
          <form
            onSubmit={handleSaveFutureTarget}
            className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
          >
            <div className="flex items-center justify-between">
              <h2 id="future-target-title" className="text-base font-semibold">
                Edit Future Target: {targetModalTpl.title}
              </h2>
              <button
                type="button"
                onClick={() => setTargetModalTpl(null)}
                aria-label="Close"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Changes apply only from the chosen future date forward so past days
              and historical logs stay accurate.
            </p>
            <div>
              <label htmlFor="fut-date" className="block text-xs font-medium">
                Effective starting date
              </label>
              <input
                id="fut-date"
                type="date"
                min={addDaysToLocalDate(todayLocalDate, 1)}
                value={targetEffectiveFrom}
                onChange={(e) => setTargetEffectiveFrom(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            {targetModalTpl.mode !== 'checklist' && (
              <div>
                <label htmlFor="fut-count" className="block text-xs font-medium">
                  Target ({targetModalTpl.unit})
                </label>
                <input
                  id="fut-count"
                  type="number"
                  min={1}
                  max={100}
                  value={targetCountDraft}
                  onChange={(e) => setTargetCountDraft(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label htmlFor="fut-mins" className="block text-xs font-medium">
                Planned minutes
              </label>
              <input
                id="fut-mins"
                type="number"
                min={1}
                max={600}
                value={targetMinutesDraft}
                onChange={(e) => setTargetMinutesDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="fut-instr" className="block text-xs font-medium">
                Instruction
              </label>
              <input
                id="fut-instr"
                value={targetInstrDraft}
                onChange={(e) => setTargetInstrDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>
            {targetError && (
              <p className="text-xs text-[var(--color-danger)]">{targetError}</p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setTargetModalTpl(null)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Schedule Target Change
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Reset Modal */}
      {confirmResetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-day-title"
        >
          <div className="w-full max-w-sm space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 id="reset-day-title" className="text-base font-semibold">
              Reset tasks for {activeDate}?
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              This clears counts, checkmarks, notes, and evidence links for{' '}
              {activeDate} only. Other dates remain untouched.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resetDay(activeDate);
                  setConfirmResetOpen(false);
                }}
                className="min-h-[44px] rounded-xl bg-[var(--color-danger-solid)] px-4 text-sm font-semibold text-white"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
