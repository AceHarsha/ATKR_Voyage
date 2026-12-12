'use client';

import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Cloud,
  CloudOff,
  HardDrive,
  RefreshCw,
} from 'lucide-react';
import type { SyncStatus } from '@/lib/types';

export function SyncStatusBadge({
  status,
  isOnline,
  queuedCount,
  onSyncClick,
}: {
  status: SyncStatus;
  isOnline: boolean;
  queuedCount: number;
  onSyncClick?: () => void;
}) {
  const effectiveStatus: SyncStatus =
    status === 'local' && !isOnline ? 'local' : status;

  let label = 'Saved locally';
  let classes =
    'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]';
  let icon = <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />;

  if (!isOnline && effectiveStatus !== 'local') {
    label =
      queuedCount > 0
        ? `Offline - changes pending (${queuedCount})`
        : 'Offline - local cache';
    classes =
      'border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-[var(--color-warning)]';
    icon = <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'syncing') {
    label = 'Syncing';
    classes =
      'border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 text-[var(--color-primary)]';
    icon = <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />;
  } else if (effectiveStatus === 'synced') {
    label = 'Synced';
    classes =
      'border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-[var(--color-success)]';
    icon = <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'offline_pending') {
    label = `Offline - changes pending${queuedCount > 0 ? ` (${queuedCount})` : ''}`;
    classes =
      'border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-[var(--color-warning)]';
    icon = <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'conflict') {
    label = 'Conflict - review required';
    classes =
      'border-[var(--color-danger)]/50 bg-[var(--color-danger)]/10 text-[var(--color-danger)]';
    icon = <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'failed') {
    label = 'Sync failed - retry';
    classes =
      'border-[var(--color-danger)]/50 bg-[var(--color-danger)]/10 text-[var(--color-danger)]';
    icon = <Cloud className="h-3.5 w-3.5" aria-hidden="true" />;
  }

  return (
    <button
      type="button"
      onClick={onSyncClick}
      className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${classes}`}
      title={label}
    >
      {icon}
      <span className="truncate max-w-[190px]">{label}</span>
    </button>
  );
}
