'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { RefreshCw, WifiOff } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { TaskCard } from '@/components/tasks/TaskCard';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { computeDailySummary } from '@/features/task-engine/calculations';

export default function OfflinePage() {
  const {
    ready,
    workspace,
    todayLocalDate,
    isOnline,
    incrementTask,
    setTaskCount,
    toggleRequirement,
  } = useVoyage();
  const [reachability, setReachability] = useState<'checking' | 'offline' | 'online'>(
    isOnline ? 'checking' : 'offline'
  );

  useEffect(() => {
    let active = true;
    fetch('/api/health', { cache: 'no-store' })
      .then((res) => {
        if (active) setReachability(res.ok ? 'online' : 'offline');
      })
      .catch(() => {
        if (active) setReachability('offline');
      });
    return () => {
      active = false;
    };
  }, [isOnline]);

  const summary = useMemo(() => {
    if (!workspace) return null;
    const logsForDate = workspace.dailyLogs.filter(
      (l) => l.localDate === todayLocalDate
    );
    return computeDailySummary({
      localDate: todayLocalDate,
      templates: workspace.taskTemplates,
      logsForDate,
      trackingStartDate: workspace.profile.trackingStartDate,
      todayLocalDate,
    });
  }, [workspace, todayLocalDate]);

  return (
    <AppShell
      title="Offline Workspace"
      subtitle="Cached local IndexedDB tracker"
    >
      <div className="space-y-5">
        <section className="rounded-2xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[var(--color-warning)]" />
              <div>
                <h2 className="text-sm font-semibold text-[var(--text-primary)]">
                  {reachability === 'online'
                    ? 'Connection restored'
                    : 'You are currently offline'}
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Your local IndexedDB task checklist works offline and saves
                  changes safely on this device. External learning platforms and
                  cloud sync require internet connectivity.
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry Connection
              </button>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[42px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 text-xs font-medium"
              >
                Open Home
              </Link>
            </div>
          </div>
        </section>

        {ready && summary && (
          <section className="space-y-3">
            <h2 className="text-sm font-semibold">
              Cached Today Mission ({todayLocalDate}) —{' '}
              {summary.completedCoreCount}/{summary.scheduledCoreCount} complete
            </h2>
            <div className="grid gap-3 md:grid-cols-2">
              {summary.evaluations
                .filter((e) => e.template.isCore)
                .map((ev) => (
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
        )}
      </div>
    </AppShell>
  );
}
