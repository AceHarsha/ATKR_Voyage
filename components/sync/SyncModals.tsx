'use client';

import React, { useState } from 'react';
import { AlertTriangle, CloudUpload, X } from 'lucide-react';
import { useVoyage } from '@/components/providers/VoyageProvider';
import type { SyncConflict } from '@/lib/types';

function formatRecordSummary(record: Record<string, unknown>): string {
  const parts: string[] = [];
  if (record.localDate ?? record.local_date) {
    parts.push(`Date: ${String(record.localDate ?? record.local_date)}`);
  }
  if (record.taskKey ?? record.task_key) {
    parts.push(`Task: ${String(record.taskKey ?? record.task_key)}`);
  }
  if (record.actualCount !== undefined || record.actual_count !== undefined) {
    parts.push(`Count: ${String(record.actualCount ?? record.actual_count)}`);
  }
  if (record.title) {
    parts.push(`Title: ${String(record.title)}`);
  }
  if (record.notes) {
    parts.push(`Notes: ${String(record.notes).slice(0, 80)}`);
  }
  return parts.join(' • ') || JSON.stringify(record).slice(0, 140);
}

export function SyncModals() {
  const {
    workspace,
    guestMigration,
    runGuestMigration,
    dismissGuestMigration,
    resolveConflict,
  } = useVoyage();
  const [migrationBusy, setMigrationBusy] = useState(false);
  const [clearGuestAfter, setClearGuestAfter] = useState(false);
  const [conflictOpen, setConflictOpen] = useState(false);

  const conflicts: SyncConflict[] = workspace?.conflicts ?? [];
  const activeConflict = conflicts[0] ?? null;

  return (
    <>
      {guestMigration?.hasGuestData && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="guest-migration-title"
        >
          <div className="w-full max-w-lg rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CloudUpload className="h-5 w-5 text-[var(--color-primary)]" />
                <h2
                  id="guest-migration-title"
                  className="text-lg font-semibold text-[var(--text-primary)]"
                >
                  Import local guest history?
                </h2>
              </div>
              <button
                type="button"
                onClick={dismissGuestMigration}
                aria-label="Keep guest data separate"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              You have local guest records on this device. Choose whether to import
              them into your cloud account or keep your cloud account separate.
            </p>

            <dl className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3 text-xs tabular-nums">
              <div>
                <dt className="text-[var(--text-secondary)]">Task logs</dt>
                <dd className="font-semibold text-[var(--text-primary)]">
                  {guestMigration.guestLogsCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-secondary)]">Focus sessions</dt>
                <dd className="font-semibold text-[var(--text-primary)]">
                  {guestMigration.guestFocusCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-secondary)]">Projects</dt>
                <dd className="font-semibold text-[var(--text-primary)]">
                  {guestMigration.guestProjectsCount}
                </dd>
              </div>
              <div>
                <dt className="text-[var(--text-secondary)]">Date/task overlaps</dt>
                <dd className="font-semibold text-[var(--color-warning)]">
                  {guestMigration.conflictingLogsCount}
                </dd>
              </div>
            </dl>

            <label className="mt-4 flex items-center gap-2 text-sm text-[var(--text-primary)]">
              <input
                type="checkbox"
                checked={clearGuestAfter}
                onChange={(e) => setClearGuestAfter(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              Clear local guest storage after successful import
            </label>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={migrationBusy}
                onClick={async () => {
                  setMigrationBusy(true);
                  await runGuestMigration('merge_keep_cloud', clearGuestAfter);
                  setMigrationBusy(false);
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[var(--color-primary-solid)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-primary-solid-hover)] disabled:opacity-50"
              >
                Import (keep existing cloud on overlap)
              </button>
              {guestMigration.conflictingLogsCount > 0 && (
                <button
                  type="button"
                  disabled={migrationBusy}
                  onClick={async () => {
                    setMigrationBusy(true);
                    await runGuestMigration('merge_prefer_guest', clearGuestAfter);
                    setMigrationBusy(false);
                  }}
                  className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
                >
                  Import &amp; replace overlaps
                </button>
              )}
              <button
                type="button"
                disabled={migrationBusy}
                onClick={dismissGuestMigration}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm text-[var(--text-secondary)]"
              >
                Keep Separate
              </button>
            </div>
          </div>
        </div>
      )}

      {conflicts.length > 0 && !conflictOpen && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-danger)]/50 bg-[var(--color-danger)]/10 p-3">
          <div className="flex items-center gap-2 text-sm text-[var(--text-primary)]">
            <AlertTriangle className="h-4 w-4 text-[var(--color-danger)]" />
            <span>
              {conflicts.length} sync conflict{conflicts.length > 1 ? 's' : ''} detected
              from multi-device edits. Review before overwriting.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setConflictOpen(true)}
            className="min-h-[40px] rounded-xl bg-[var(--color-danger-solid)] px-3 py-1.5 text-xs font-semibold text-white"
          >
            Review Conflict
          </button>
        </div>
      )}

      {activeConflict && conflictOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="conflict-dialog-title"
        >
          <div className="w-full max-w-xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="conflict-dialog-title"
                  className="text-lg font-semibold text-[var(--text-primary)]"
                >
                  Resolve Sync Conflict ({activeConflict.entityType})
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Another device updated this record (cloud rev{' '}
                  {activeConflict.serverRevision}). Choose which version to keep.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConflictOpen(false)}
                aria-label="Close conflict dialog"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[var(--text-secondary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-primary)]">
                  This Device (Local)
                </p>
                <p className="mt-1.5 text-xs text-[var(--text-primary)] break-words">
                  {formatRecordSummary(activeConflict.localPayload)}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--color-success)]">
                  Cloud Version
                </p>
                <p className="mt-1.5 text-xs text-[var(--text-primary)] break-words">
                  {formatRecordSummary(activeConflict.serverRecord)}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={async () => {
                  await resolveConflict({
                    conflict: activeConflict,
                    choice: 'keep_local',
                  });
                  if (conflicts.length <= 1) setConflictOpen(false);
                }}
                className="min-h-[44px] flex-1 rounded-xl bg-[var(--color-primary-solid)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Keep This Device
              </button>
              <button
                type="button"
                onClick={async () => {
                  await resolveConflict({
                    conflict: activeConflict,
                    choice: 'use_cloud',
                  });
                  if (conflicts.length <= 1) setConflictOpen(false);
                }}
                className="min-h-[44px] flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
              >
                Use Cloud Version
              </button>
              {activeConflict.entityType === 'daily_logs' && (
                <button
                  type="button"
                  onClick={async () => {
                    const localCount = Number(
                      activeConflict.localPayload.actualCount ?? 0
                    );
                    const cloudCount = Number(
                      activeConflict.serverRecord.actual_count ?? 0
                    );
                    const localNotes = String(
                      activeConflict.localPayload.notes ?? ''
                    );
                    const cloudNotes = String(
                      activeConflict.serverRecord.notes ?? ''
                    );
                    const mergedNotes = [localNotes, cloudNotes]
                      .filter(Boolean)
                      .join(' | ');
                    await resolveConflict({
                      conflict: activeConflict,
                      choice: 'merged',
                      mergedPayload: {
                        ...activeConflict.localPayload,
                        actualCount: Math.max(localCount, cloudCount),
                        notes: mergedNotes,
                      },
                    });
                    if (conflicts.length <= 1) setConflictOpen(false);
                  }}
                  className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)]"
                >
                  Merge (Higher count + Notes)
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
