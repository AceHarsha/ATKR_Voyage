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

export function formatSyncStatusLabel({
  status,
  isOnline,
  queuedCount,
  isGuest = true,
}: {
  status: SyncStatus;
  isOnline: boolean;
  queuedCount: number;
  isGuest?: boolean;
}): string {
  if (isGuest || status === 'local') {
    return isOnline ? 'Guest mode' : 'Offline - changes saved locally';
  }
  if (!isOnline || status === 'offline_pending') {
    return `Offline - changes saved locally${queuedCount > 0 ? ` (${queuedCount})` : ''}`;
  }
  if (status === 'connecting') return 'Connecting';
  if (status === 'syncing') return 'Syncing';
  if (status === 'synced') return 'All changes synced';
  if (status === 'conflict') return 'Conflict detected';
  if (status === 'failed') return 'Sync failed';
  return 'Guest mode';
}

export function SyncStatusBadge({
  status,
  isOnline,
  queuedCount,
  isGuest = true,
  onSyncClick,
}: {
  status: SyncStatus;
  isOnline: boolean;
  queuedCount: number;
  isGuest?: boolean;
  onSyncClick?: () => void;
}) {
  const effectiveStatus: SyncStatus =
    isGuest || status === 'local' ? 'local' : status;

  const label = formatSyncStatusLabel({
    status: effectiveStatus,
    isOnline,
    queuedCount,
    isGuest,
  });

  let classes =
    'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)]';
  let icon = <HardDrive className="h-3.5 w-3.5" aria-hidden="true" />;

  if (!isOnline && effectiveStatus !== 'local') {
    classes =
      'border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-[var(--color-warning)]';
    icon = <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'connecting' || effectiveStatus === 'syncing') {
    classes =
      'border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 text-[var(--color-primary)]';
    icon = <RefreshCw className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />;
  } else if (effectiveStatus === 'synced') {
    classes =
      'border-[var(--color-success)]/40 bg-[var(--color-success)]/10 text-[var(--color-success)]';
    icon = <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'offline_pending') {
    classes =
      'border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 text-[var(--color-warning)]';
    icon = <CloudOff className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'conflict') {
    classes =
      'border-[var(--color-danger)]/50 bg-[var(--color-danger)]/10 text-[var(--color-danger)]';
    icon = <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />;
  } else if (effectiveStatus === 'failed') {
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
      <span className="truncate max-w-[220px]">{label}</span>
    </button>
  );
}
