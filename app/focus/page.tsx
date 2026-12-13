'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Pause, Play, Square, Timer } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { makeUuid } from '@/lib/storage/repository';
import { getEffectiveTemplatesForDate } from '@/features/task-engine/calculations';
import type { FocusSession } from '@/lib/types';

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function FocusContent() {
  const searchParams = useSearchParams();
  const {
    ready,
    ownerId,
    workspace,
    todayLocalDate,
    saveFocus,
    updateSettings,
  } = useVoyage();

  const initialTask = searchParams.get('task');

  const [selectedTaskKey, setSelectedTaskKey] = useState<string>(
    initialTask ?? ''
  );
  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [workMinsDraft, setWorkMinsDraft] = useState<number | null>(null);
  const [breakMinsDraft, setBreakMinsDraft] = useState<number | null>(null);
  const [nowMs, setNowMs] = useState<number>(0);

  const workMins =
    workMinsDraft ?? workspace?.profile.preferences.focusWorkMinutes ?? 25;
  const breakMins =
    breakMinsDraft ?? workspace?.profile.preferences.focusBreakMinutes ?? 5;

  const activeSession = useMemo(() => {
    if (!workspace) return null;
    return (
      workspace.focusSessions.find(
        (s) => s.status === 'running' || s.status === 'paused'
      ) ?? null
    );
  }, [workspace]);

  // Live tick computed from timestamps (resilient across reloads & backgrounding)
  useEffect(() => {
    const syncTick = () => setNowMs(Date.now());
    const raf = window.requestAnimationFrame(syncTick);
    if (!activeSession || activeSession.status !== 'running') {
      return () => window.cancelAnimationFrame(raf);
    }
    const id = window.setInterval(syncTick, 500);
    document.addEventListener('visibilitychange', syncTick);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncTick);
    };
  }, [activeSession]);

  if (!ready || !workspace) {
    return (
      <AppShell title="Focus Mode">
        <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const effectiveTemplates = getEffectiveTemplatesForDate(
    workspace.taskTemplates,
    todayLocalDate
  );

  const computeCurrentElapsed = (session: FocusSession): number => {
    if (session.status !== 'running' || !session.lastResumedAt) {
      return session.elapsedSeconds;
    }
    const delta = Math.max(
      0,
      Math.floor((nowMs - Date.parse(session.lastResumedAt)) / 1000)
    );
    return session.elapsedSeconds + delta;
  };

  const currentElapsed = activeSession ? computeCurrentElapsed(activeSession) : 0;
  const targetDurationSeconds =
    (activeSession
      ? activeSession.plannedMinutes
      : phase === 'work'
        ? workMins
        : breakMins) * 60;
  const remainingSeconds = Math.max(0, targetDurationSeconds - currentElapsed);

  const handleStart = async () => {
    const nowIso = new Date().toISOString();
    const planned = phase === 'work' ? workMins : breakMins;
    const session: FocusSession = {
      id: makeUuid(),
      ownerId,
      localDate: todayLocalDate,
      taskKey: selectedTaskKey || null,
      startedAt: nowIso,
      endedAt: null,
      elapsedSeconds: 0,
      plannedMinutes: planned,
      status: 'running',
      lastResumedAt: nowIso,
      revision: 1,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setNowMs(Date.now());
    await saveFocus(session, 0);
  };

  const handlePause = async () => {
    if (!activeSession || activeSession.status !== 'running') return;
    const totalElapsed = computeCurrentElapsed(activeSession);
    const nowIso = new Date().toISOString();
    await saveFocus(
      {
        ...activeSession,
        elapsedSeconds: totalElapsed,
        status: 'paused',
        lastResumedAt: null,
        revision: activeSession.revision + 1,
        updatedAt: nowIso,
      },
      activeSession.revision
    );
  };

  const handleResume = async () => {
    if (!activeSession || activeSession.status !== 'paused') return;
    const nowIso = new Date().toISOString();
    setNowMs(Date.now());
    await saveFocus(
      {
        ...activeSession,
        status: 'running',
        lastResumedAt: nowIso,
        revision: activeSession.revision + 1,
        updatedAt: nowIso,
      },
      activeSession.revision
    );
  };

  const handleEndSession = async () => {
    if (!activeSession) return;
    const totalElapsed = computeCurrentElapsed(activeSession);
    const nowIso = new Date().toISOString();
    const reachedGoal = totalElapsed >= activeSession.plannedMinutes * 60;
    await saveFocus(
      {
        ...activeSession,
        elapsedSeconds: totalElapsed,
        endedAt: nowIso,
        status: reachedGoal ? 'completed' : 'ended',
        lastResumedAt: null,
        revision: activeSession.revision + 1,
        updatedAt: nowIso,
      },
      activeSession.revision
    );
  };

  const history = [...workspace.focusSessions]
    .filter((s) => s.status === 'completed' || s.status === 'ended')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));

  const todayMeasuredSeconds = workspace.focusSessions
    .filter((s) => s.localDate === todayLocalDate)
    .reduce(
      (sum, s) =>
        sum +
        (s.id === activeSession?.id ? currentElapsed : s.elapsedSeconds),
      0
    );

  return (
    <AppShell
      title="Focus Mode"
      subtitle="Timestamp-accurate Pomodoro timer; opening or running a timer never auto-completes tasks"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={Boolean(activeSession)}
                onClick={() => setPhase('work')}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold ${
                  phase === 'work'
                    ? 'bg-[var(--color-primary-solid)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                Focus ({workMins}m)
              </button>
              <button
                type="button"
                disabled={Boolean(activeSession)}
                onClick={() => setPhase('break')}
                className={`min-h-[38px] rounded-xl px-3 text-xs font-semibold ${
                  phase === 'break'
                    ? 'bg-[var(--color-success-solid)] text-white'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                }`}
              >
                Break ({breakMins}m)
              </button>
            </div>

            <span className="text-xs text-[var(--text-secondary)] tabular-nums">
              Today recorded: {Math.round(todayMeasuredSeconds / 60)} min (
              {todayMeasuredSeconds}s)
            </span>
          </div>

          {/* Clock */}
          <div className="my-8 text-center">
            <p
              data-testid="focus-clock-display"
              className="text-6xl font-bold tracking-tight tabular-nums text-[var(--text-primary)] sm:text-7xl"
            >
              {formatClock(remainingSeconds)}
            </p>
            <p className="mt-2 text-xs text-[var(--text-secondary)] tabular-nums">
              {activeSession
                ? `Elapsed: ${formatClock(currentElapsed)} of ${activeSession.plannedMinutes}:00 planned`
                : 'Ready to begin measured study session'}
            </p>
          </div>

          {/* Task link & Controls */}
          <div className="space-y-4">
            <div>
              <label
                htmlFor="focus-task-select"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Linked task (optional)
              </label>
              <select
                id="focus-task-select"
                disabled={Boolean(activeSession)}
                value={activeSession?.taskKey ?? selectedTaskKey}
                onChange={(e) => setSelectedTaskKey(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm"
              >
                <option value="">General Study Session</option>
                {effectiveTemplates.map((t) => (
                  <option key={t.id} value={t.stableTaskKey}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              {!activeSession && (
                <button
                  type="button"
                  onClick={() => void handleStart()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-solid)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  <Play className="h-4 w-4" />
                  Start Focus Session
                </button>
              )}

              {activeSession?.status === 'running' && (
                <button
                  type="button"
                  onClick={() => void handlePause()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 text-sm font-semibold"
                >
                  <Pause className="h-4 w-4" />
                  Pause
                </button>
              )}

              {activeSession?.status === 'paused' && (
                <button
                  type="button"
                  onClick={() => void handleResume()}
                  className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-solid)] px-5 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  <Play className="h-4 w-4" />
                  Resume
                </button>
              )}

              {activeSession && (
                <button
                  type="button"
                  onClick={() => void handleEndSession()}
                  className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[var(--color-danger)]/50 bg-[var(--color-danger)]/10 px-5 text-sm font-semibold text-[var(--color-danger)]"
                >
                  <Square className="h-4 w-4" />
                  End &amp; Record
                </button>
              )}
            </div>
          </div>

          {/* Duration settings */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-4">
            <div>
              <label htmlFor="work-mins" className="block text-xs text-[var(--text-secondary)]">
                Work duration (min)
              </label>
              <input
                id="work-mins"
                type="number"
                min={5}
                max={120}
                disabled={Boolean(activeSession)}
                value={workMins}
                onChange={(e) => {
                  const val = Math.max(5, Math.min(120, Number(e.target.value) || 25));
                  setWorkMinsDraft(val);
                }}
                onBlur={() =>
                  void updateSettings({
                    preferences: {
                      ...workspace.profile.preferences,
                      focusWorkMinutes: workMins,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="break-mins" className="block text-xs text-[var(--text-secondary)]">
                Break duration (min)
              </label>
              <input
                id="break-mins"
                type="number"
                min={1}
                max={60}
                disabled={Boolean(activeSession)}
                value={breakMins}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(60, Number(e.target.value) || 5));
                  setBreakMinsDraft(val);
                }}
                onBlur={() =>
                  void updateSettings({
                    preferences: {
                      ...workspace.profile.preferences,
                      focusBreakMinutes: breakMins,
                    },
                  })
                }
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Session History */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2">
            <Timer className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-sm font-semibold">Recorded Sessions</h2>
          </div>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            Measured elapsed durations only; no simulated completions.
          </p>
          {history.length === 0 ? (
            <p className="mt-6 text-center text-xs text-[var(--text-secondary)]">
              No completed focus sessions recorded yet.
            </p>
          ) : (
            <ul className="mt-4 space-y-2">
              {history.slice(0, 15).map((s) => (
                <li
                  key={s.id}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs tabular-nums"
                >
                  <div className="flex items-center justify-between font-medium">
                    <span>{s.taskKey ?? 'General Study'}</span>
                    <span>{formatClock(s.elapsedSeconds)}</span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {s.localDate} • Planned {s.plannedMinutes}m • {s.status}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}

export default function FocusPage() {
  return (
    <Suspense
      fallback={
        <AppShell title="Focus Mode">
          <div className="h-48 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
        </AppShell>
      }
    >
      <FocusContent />
    </Suspense>
  );
}
