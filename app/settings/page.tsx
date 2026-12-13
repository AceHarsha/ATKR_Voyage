'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Bell,
  CalendarPlus,
  Cloud,
  Download,
  FileSpreadsheet,
  LogOut,
  RefreshCw,
  Smartphone,
  Trash2,
  Upload,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { formatSyncStatusLabel } from '@/components/ui/StatusBadge';
import { getTimezonesList } from '@/lib/dates';
import { getSupabaseConfigIssue } from '@/lib/supabase/config';
import {
  applyBackupImport,
  type BackupImportPreview,
  clearGuestInitializedFlag,
  clearOwnerLocalData,
  exportOwnerCsvLogs,
  exportOwnerJsonBackup,
  previewBackupImport,
} from '@/lib/storage/repository';
import { createClient } from '@/lib/supabase/client';
import type { LanguagePreference, SkillLevel, ThemeMode } from '@/lib/types';

function downloadTextFile(filename: string, content: string, mime: string) {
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

function buildRecurringIcs(params: {
  timeZone: string;
  timeHHmm: string;
  todayLocalDate: string;
}): string {
  const [hh, mm] = params.timeHHmm.split(':');
  const ymd = params.todayLocalDate.replace(/-/g, '');
  const dtStart = `${ymd}T${hh ?? '20'}${mm ?? '00'}00`;
  const uid = `atkr-voyage-reminder@voyage.local`;
  const stamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//ATKR Voyage//Daily Study Reminder//EN',
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${params.timeZone}:${dtStart}`,
    'DURATION:PT15M',
    'RRULE:FREQ=DAILY',
    'SUMMARY:ATKR Voyage Daily Mission Check-In',
    'DESCRIPTION:Complete your 9 daily engineering and aptitude goals in ATKR Voyage.',
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:ATKR Voyage Daily Check-In',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');
}

export default function SettingsPage() {
  const {
    ready,
    ownerId,
    isGuest,
    authUser,
    supabaseConfigured,
    workspace,
    todayLocalDate,
    isOnline,
    syncStatus,
    syncError,
    lastSyncedAt,
    canInstallPwa,
    isStandalone,
    triggerPwaInstall,
    updateSettings,
    refreshWorkspace,
    syncNow,
    signOutCloud,
  } = useVoyage();

  const [displayNameDraft, setDisplayNameDraft] = useState<string | null>(null);
  const [timezoneDraft, setTimezoneDraft] = useState<string | null>(null);
  const [themeDraft, setThemeDraft] = useState<ThemeMode | null>(null);
  const [languageDraft, setLanguageDraft] = useState<LanguagePreference | null>(null);
  const [difficultyDraft, setDifficultyDraft] = useState<SkillLevel | null>(null);
  const [reminderEnabledDraft, setReminderEnabledDraft] = useState<boolean | null>(null);
  const [reminderTimeDraft, setReminderTimeDraft] = useState<string | null>(null);
  const [reduceMotionDraft, setReduceMotionDraft] = useState<boolean | null>(null);
  const [savedFlag, setSavedFlag] = useState(false);

  const [importPreview, setImportPreview] = useState<BackupImportPreview | null>(
    null
  );
  const [importError, setImportError] = useState<string | null>(null);
  const [importDone, setImportDone] = useState(false);

  const [signOutWarningOpen, setSignOutWarningOpen] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState('');
  const [destructiveStatus, setDestructiveStatus] = useState<string | null>(null);

  const timezones = useMemo(() => getTimezonesList(), []);

  const displayName = displayNameDraft ?? workspace?.profile.displayName ?? '';
  const timezone = timezoneDraft ?? workspace?.profile.timezone ?? 'Asia/Kolkata';
  const theme = themeDraft ?? workspace?.profile.theme ?? 'system';
  const language = languageDraft ?? workspace?.profile.preferences.language ?? 'both';
  const difficulty = difficultyDraft ?? workspace?.profile.preferences.difficulty ?? 'beginner';
  const reminderEnabled =
    reminderEnabledDraft ?? workspace?.profile.preferences.reminderEnabled ?? false;
  const reminderTime =
    reminderTimeDraft ?? workspace?.profile.preferences.reminderTime ?? '20:00';
  const reduceMotion =
    reduceMotionDraft ?? workspace?.profile.preferences.reduceMotion ?? false;

  if (!ready || !workspace) {
    return (
      <AppShell title="Profile & Settings">
        <div className="h-60 animate-pulse rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]" />
      </AppShell>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      displayName: displayName.trim() || 'Voyager',
      timezone,
      theme,
      preferences: {
        ...workspace.profile.preferences,
        language,
        difficulty,
        reminderEnabled,
        reminderTime,
        reduceMotion,
      },
    });
    setSavedFlag(true);
    setDisplayNameDraft(null);
    setTimezoneDraft(null);
    setThemeDraft(null);
    setLanguageDraft(null);
    setDifficultyDraft(null);
    setReminderEnabledDraft(null);
    setReminderTimeDraft(null);
    setReduceMotionDraft(null);
    setTimeout(() => setSavedFlag(false), 2000);
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportDone(false);
    try {
      const text = await file.text();
      const preview = await previewBackupImport(ownerId, text);
      setImportPreview(preview);
    } catch (err) {
      setImportPreview(null);
      setImportError(
        err instanceof Error ? err.message : 'Unable to parse backup file.'
      );
    }
    e.target.value = '';
  };

  const handleApplyImport = async (
    mode: 'merge_keep_existing' | 'merge_overwrite_conflicts' | 'replace_all'
  ) => {
    if (!importPreview) return;
    await applyBackupImport({
      ownerId,
      data: importPreview.data,
      mode,
    });
    setImportPreview(null);
    setImportDone(true);
    await refreshWorkspace();
  };

  const handleSignOutClick = async () => {
    const res = await signOutCloud(false);
    if (res.blockedByUnsynced) {
      setSignOutWarningOpen(true);
    }
  };

  const handleConfirmDestructiveReset = async () => {
    if (deletePhrase.trim() !== 'DELETE') return;
    if (!isGuest) {
      const supabase = createClient();
      if (supabase) {
        const { error } = await supabase.rpc('delete_my_cloud_data');
        if (error) {
          setDestructiveStatus(`Cloud deletion error: ${error.message}`);
          return;
        }
      }
      await signOutCloud(true);
      setDestructiveStatus(
        'Cloud records and local cache deleted. To delete your Supabase Auth user login permanently, remove your user in the Supabase Dashboard Auth Users list.'
      );
    } else {
      await clearOwnerLocalData(ownerId);
      clearGuestInitializedFlag();
      await refreshWorkspace();
      setDestructiveStatus('Local guest data reset cleanly.');
    }
    setDeleteConfirmOpen(false);
    setDeletePhrase('');
  };

  return (
    <AppShell
      title="Profile & Settings"
      subtitle="Preferences, timezone, PWA installation, backups, and cloud account"
    >
      <div className="space-y-6 max-w-4xl">
        {/* Profile & Preferences Form */}
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5"
        >
          <h2 className="text-base font-semibold">Student Preferences</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="set-name" className="block text-xs font-medium">
                Display name
              </label>
              <input
                id="set-name"
                required
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayNameDraft(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="set-theme" className="block text-xs font-medium">
                Theme
              </label>
              <select
                id="set-theme"
                value={theme}
                onChange={(e) => setThemeDraft(e.target.value as ThemeMode)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm"
              >
                <option value="system">System default</option>
                <option value="dark">Dark</option>
                <option value="light">Light</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-tz" className="block text-xs font-medium">
                Local calendar timezone (applies prospectively)
              </label>
              <select
                id="set-tz"
                value={timezone}
                onChange={(e) => setTimezoneDraft(e.target.value)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm"
              >
                {timezones.map((tz) => (
                  <option key={tz} value={tz}>
                    {tz}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="set-lang" className="block text-xs font-medium">
                Programming language focus
              </label>
              <select
                id="set-lang"
                value={language}
                onChange={(e) =>
                  setLanguageDraft(e.target.value as LanguagePreference)
                }
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm"
              >
                <option value="both">Java &amp; Python</option>
                <option value="java">Java</option>
                <option value="python">Python</option>
              </select>
            </div>

            <div>
              <label htmlFor="set-diff" className="block text-xs font-medium">
                Practice difficulty
              </label>
              <select
                id="set-diff"
                value={difficulty}
                onChange={(e) => setDifficultyDraft(e.target.value as SkillLevel)}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-sm"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
                <option value="mixed">Mixed</option>
              </select>
            </div>

            <div className="flex items-end pb-1">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={reduceMotion}
                  onChange={(e) => setReduceMotionDraft(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                Reduce animations &amp; companion motion
              </label>
            </div>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[var(--color-primary-solid)] px-5 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
            >
              Save Preferences
            </button>
            {savedFlag && (
              <span className="text-xs font-medium text-[var(--color-success)]">
                Preferences updated!
              </span>
            )}
          </div>
        </form>

        {/* Reminders */}
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-base font-semibold">Study Reminders</h2>
          </div>
          <p className="text-xs text-[var(--text-secondary)]">
            Configure an in-app daily reminder banner while the app is open, or
            download a recurring `.ics` calendar event in {timezone}. Background
            Web Push notifications are currently unavailable (VAPID keys are not
            configured).
          </p>

          <div className="flex flex-wrap items-center gap-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={reminderEnabled}
                onChange={(e) => setReminderEnabledDraft(e.target.checked)}
                className="h-4 w-4 accent-[var(--color-primary)]"
              />
              Enable in-app reminder banner
            </label>
            <div className="flex items-center gap-2">
              <label htmlFor="rem-time" className="text-xs text-[var(--text-secondary)]">
                Time:
              </label>
              <input
                id="rem-time"
                type="time"
                value={reminderTime}
                onChange={(e) => setReminderTimeDraft(e.target.value)}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                const ics = buildRecurringIcs({
                  timeZone: timezone,
                  timeHHmm: reminderTime,
                  todayLocalDate,
                });
                downloadTextFile(
                  'atkr-voyage-daily-reminder.ics',
                  ics,
                  'text/calendar;charset=utf-8'
                );
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium"
            >
              <CalendarPlus className="h-4 w-4 text-[var(--color-primary)]" />
              Download Recurring .ics Reminder
            </button>
          </div>
        </section>

        {/* PWA Installation Guide (hidden when already standalone) */}
        {!isStandalone && (
          <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-[var(--color-primary)]" />
                <h2 className="text-base font-semibold">
                  Install App on Phone or Desktop
                </h2>
              </div>
              {canInstallPwa && (
                <button
                  type="button"
                  onClick={() => void triggerPwaInstall()}
                  className="min-h-[40px] rounded-xl bg-[var(--color-primary-solid)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  Install App
                </button>
              )}
            </div>
            <div className="grid gap-3 text-xs text-[var(--text-secondary)] sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  Android (Chrome)
                </p>
                <p className="mt-1">
                  Tap the browser menu (⋮) and choose{' '}
                  <strong>Install app</strong> or{' '}
                  <strong>Add to Home screen</strong>.
                </p>
              </div>
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3">
                <p className="font-semibold text-[var(--text-primary)]">
                  iPhone / iPad (Safari)
                </p>
                <p className="mt-1">
                  Tap <strong>Share</strong>, select{' '}
                  <strong>Add to Home Screen</strong>, keep{' '}
                  <strong>Open as Web App</strong> enabled, and tap Add.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* Data Backup & Restore */}
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <h2 className="text-base font-semibold">Backup Export &amp; Import</h2>
          {isGuest && (
            <p className="text-xs text-[var(--color-warning)]">
              Guest Mode saves history in browser IndexedDB on this device.
              Clearing browser site data removes guest history unless you export
              a JSON backup or sign in for cloud sync.
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                const json = await exportOwnerJsonBackup(ownerId);
                downloadTextFile(
                  `atkr-voyage-backup-${todayLocalDate}.json`,
                  JSON.stringify(json, null, 2),
                  'application/json'
                );
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-medium"
            >
              <Download className="h-4 w-4" />
              Export JSON Backup
            </button>

            <button
              type="button"
              onClick={async () => {
                const csv = await exportOwnerCsvLogs(ownerId);
                downloadTextFile(
                  `atkr-voyage-logs-${todayLocalDate}.csv`,
                  csv,
                  'text/csv;charset=utf-8'
                );
              }}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-medium"
            >
              <FileSpreadsheet className="h-4 w-4" />
              Export CSV Logs
            </button>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)]/15 px-4 text-xs font-semibold text-[var(--color-primary)]">
              <Upload className="h-4 w-4" />
              <span>Import JSON Backup</span>
              <input
                type="file"
                accept="application/json,.json"
                onChange={handleFileSelected}
                className="sr-only"
              />
            </label>
          </div>

          {importError && (
            <p className="text-xs text-[var(--color-danger)]">{importError}</p>
          )}
          {importDone && (
            <p className="text-xs text-[var(--color-success)]">
              Backup imported cleanly.
            </p>
          )}

          {importPreview && (
            <div className="rounded-xl border border-[var(--color-primary)]/40 bg-[var(--bg-elevated)] p-4 text-xs space-y-3">
              <p className="font-semibold text-[var(--text-primary)]">
                Import Preview ({importPreview.counts.dailyLogs} task logs,{' '}
                {importPreview.counts.focusSessions} focus sessions,{' '}
                {importPreview.counts.projects} projects,{' '}
                {importPreview.conflictingDailyLogsCount} conflicting date/task
                logs)
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void handleApplyImport('merge_keep_existing')}
                  className="min-h-[40px] rounded-xl bg-[var(--color-primary-solid)] px-3 font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  Merge (Keep Existing)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void handleApplyImport('merge_overwrite_conflicts')
                  }
                  className="min-h-[40px] rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-3 font-medium"
                >
                  Merge (Overwrite Conflicts)
                </button>
                <button
                  type="button"
                  onClick={() => void handleApplyImport('replace_all')}
                  className="min-h-[40px] rounded-xl border border-[var(--color-danger)]/50 px-3 font-medium text-[var(--color-danger)]"
                >
                  Replace All Local Data
                </button>
                <button
                  type="button"
                  onClick={() => setImportPreview(null)}
                  className="min-h-[40px] px-3 text-[var(--text-secondary)]"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Cloud Account & Destructive Actions */}
        <section className="space-y-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
          <div className="flex items-center gap-2">
            <Cloud className="h-4 w-4 text-[var(--color-primary)]" />
            <h2 className="text-base font-semibold">Cloud Account &amp; Sync</h2>
          </div>

          {isGuest ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[var(--text-secondary)]">
                  {supabaseConfigured
                    ? 'Status: Guest mode — Local IndexedDB active. Sign in to enable multi-device cloud sync.'
                    : 'Status: Guest mode — Configure Supabase environment variables to enable optional cloud sync.'}
                </p>
                <Link
                  href="/auth"
                  className="inline-flex min-h-[44px] items-center rounded-xl bg-[var(--color-primary-solid)] px-4 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  {supabaseConfigured ? 'Sign In / Create Account' : 'View Auth Setup'}
                </Link>
              </div>
              {getSupabaseConfigIssue() && (
                <p className="text-xs font-medium text-[var(--color-danger)]">
                  {getSupabaseConfigIssue()}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-[var(--text-primary)]">
                    Signed in as {authUser?.email}
                  </p>
                  <p className="text-[var(--text-secondary)]">
                    Sync status:{' '}
                    {formatSyncStatusLabel({
                      status: syncStatus,
                      isOnline,
                      queuedCount: workspace.queuedCount,
                      isGuest: false,
                    })}
                    {lastSyncedAt
                      ? ` • Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}`
                      : ''}
                  </p>
                  {syncError && (
                    <p className="mt-0.5 text-[var(--color-danger)]">{syncError}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void syncNow()}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    {syncStatus === 'failed' ? 'Retry Sync' : 'Sync Now'}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOutClick()}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] px-3.5 text-xs font-medium text-[var(--text-primary)]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="border-t border-[var(--border-subtle)] pt-4">
            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--color-danger)]/50 px-3.5 text-xs font-medium text-[var(--color-danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {isGuest ? 'Reset Local Guest Data' : 'Delete My Cloud Records'}
            </button>
            {destructiveStatus && (
              <p className="mt-2 text-xs text-[var(--text-secondary)]">
                {destructiveStatus}
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Unsynced changes warning before sign-out */}
      {signOutWarningOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <div className="flex items-center gap-2 text-[var(--color-warning)]">
              <AlertTriangle className="h-5 w-5" />
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Unsynced local changes exist
              </h2>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Signing out clears account-private cached data on this device.
              Pending mutations not yet synced will be discarded unless you sync
              first.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSignOutWarningOpen(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  await signOutCloud(true);
                  setSignOutWarningOpen(false);
                }}
                className="min-h-[44px] rounded-xl bg-[var(--color-danger-solid)] px-4 text-sm font-semibold text-white"
              >
                Sign Out &amp; Clear Cache
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmed Destructive Action Modal */}
      {deleteConfirmOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
            <h2 className="text-base font-semibold text-[var(--color-danger)]">
              {isGuest
                ? 'Confirm Reset Local Guest Data'
                : 'Confirm Delete Cloud Records'}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Type <strong>DELETE</strong> to confirm removing all records for
              this workspace. Export a JSON backup first if you want a copy.
            </p>
            <input
              value={deletePhrase}
              onChange={(e) => setDeletePhrase(e.target.value)}
              placeholder="Type DELETE"
              aria-label="Confirmation phrase"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteConfirmOpen(false)}
                className="min-h-[44px] rounded-xl border border-[var(--border-subtle)] px-4 text-sm"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletePhrase.trim() !== 'DELETE'}
                onClick={() => void handleConfirmDestructiveReset()}
                className="min-h-[44px] rounded-xl bg-[var(--color-danger-solid)] px-4 text-sm font-semibold text-white disabled:opacity-40"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
