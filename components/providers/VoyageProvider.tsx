'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { getLocalDateString, DEFAULT_TIMEZONE } from '@/lib/dates';
import { getDb, GUEST_OWNER_ID } from '@/lib/storage/db';
import {
  addPracticeOutcome,
  addProjectActivity,
  archiveCustomTask,
  clearOwnerLocalData,
  createCustomTask,
  ensureOwnerSeeded,
  incrementDailyLogDelta,
  loadOwnerWorkspace,
  markGuestInitialized,
  migrateGuestToCloud,
  type OwnerWorkspaceSnapshot,
  previewGuestMigration,
  type GuestMigrationPreview,
  resetDayLogs,
  restoreDailyLogSnapshot,
  saveFocusSession,
  toggleDailyLogRequirement,
  updateFutureTaskTarget,
  updateProfile,
  upsertCommunicationLog,
  upsertDailyLog,
  upsertProject,
  upsertProjectMilestone,
  upsertResourceBookmark,
} from '@/lib/storage/repository';
import {
  resolveSyncConflict,
  runCloudSync,
} from '@/features/sync/cloud-sync';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import type {
  DailyLog,
  FocusSession,
  Project,
  ResourceCategory,
  SelfAssessment,
  SkillLevel,
  SyncConflict,
  SyncStatus,
  TaskMode,
  TaskTemplate,
  UndoEntry,
  UserProfile,
} from '@/lib/types';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface AuthUserInfo {
  id: string;
  email: string | null;
}

interface VoyageContextValue {
  ready: boolean;
  ownerId: string;
  isGuest: boolean;
  authUser: AuthUserInfo | null;
  supabaseConfigured: boolean;
  workspace: OwnerWorkspaceSnapshot | null;
  todayLocalDate: string;
  isOnline: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  lastSyncedAt: string | null;
  undoStack: UndoEntry[];
  redoStack: UndoEntry[];
  liveAnnouncement: string;
  swUpdateAvailable: boolean;
  canInstallPwa: boolean;
  isStandalone: boolean;
  reminderDueBanner: boolean;
  guestMigration: GuestMigrationPreview | null;
  dismissReminderBanner: () => void;
  applySwUpdate: () => void;
  triggerPwaInstall: () => Promise<boolean>;
  refreshWorkspace: () => Promise<void>;
  syncNow: () => Promise<void>;
  incrementTask: (localDate: string, template: TaskTemplate, delta: number) => Promise<void>;
  setTaskCount: (localDate: string, template: TaskTemplate, count: number) => Promise<void>;
  toggleRequirement: (
    localDate: string,
    template: TaskTemplate,
    reqId: string
  ) => Promise<void>;
  updateTaskMeta: (
    localDate: string,
    template: TaskTemplate,
    notes: string,
    evidenceUrl: string | null
  ) => Promise<void>;
  undoLastTaskAction: () => Promise<void>;
  redoLastTaskAction: () => Promise<void>;
  resetDay: (localDate: string) => Promise<void>;
  editFutureTarget: (params: {
    stableTaskKey: string;
    effectiveFrom: string;
    targetCount: number;
    plannedMinutes: number;
    instruction: string;
  }) => Promise<void>;
  addOptionalTask: (params: {
    title: string;
    instruction: string;
    mode: TaskMode;
    targetCount: number;
    unit: string;
    plannedMinutes: number;
  }) => Promise<void>;
  removeOptionalTask: (templateId: string) => Promise<void>;
  saveFocus: (session: FocusSession, expectedRevision: number) => Promise<void>;
  saveProject: (
    input: Omit<Project, 'id' | 'ownerId' | 'revision' | 'createdAt' | 'updatedAt'> & {
      id?: string;
    }
  ) => Promise<Project>;
  saveMilestone: (input: {
    id?: string;
    projectId: string;
    title: string;
    status: 'pending' | 'completed';
  }) => Promise<void>;
  logProjectWork: (params: {
    projectId: string;
    milestoneId: string | null;
    localDate: string;
    notes: string;
    evidenceUrl: string | null;
    alsoCompleteDevTask?: boolean;
  }) => Promise<void>;
  saveCommunicationEntry: (params: {
    localDate: string;
    topic: string;
    videoUrl: string | null;
    selfAssessment: SelfAssessment;
    notes: string;
  }) => Promise<void>;
  saveBookmarkEntry: (input: {
    id?: string;
    seedResourceId?: string | null;
    title: string;
    url: string;
    category: ResourceCategory;
    level: SkillLevel;
    favorite: boolean;
    notes: string;
    archivedAt?: string | null;
  }) => Promise<void>;
  logPracticeOutcome: (params: {
    localDate: string;
    category: ResourceCategory;
    title: string;
    url: string | null;
    outcome: 'solved' | 'revisit' | 'attempted';
    notes: string;
  }) => Promise<void>;
  updateSettings: (
    patch: Partial<Omit<UserProfile, 'ownerId' | 'createdAt' | 'revision'>>
  ) => Promise<void>;
  resolveConflict: (params: {
    conflict: SyncConflict;
    choice: 'use_cloud' | 'keep_local' | 'merged';
    mergedPayload?: Record<string, unknown>;
  }) => Promise<void>;
  runGuestMigration: (
    strategy: 'merge_keep_cloud' | 'merge_prefer_guest',
    clearGuestAfter: boolean
  ) => Promise<void>;
  dismissGuestMigration: () => void;
  signOutCloud: (forceClearUnsynced?: boolean) => Promise<{ blockedByUnsynced: boolean }>;
}

const VoyageContext = createContext<VoyageContextValue | null>(null);

export function VoyageProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const supabaseConfigured = useMemo(() => isSupabaseConfigured(), []);
  const [ready, setReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUserInfo | null>(null);
  const [workspace, setWorkspace] = useState<OwnerWorkspaceSnapshot | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('local');
  const [syncError, setSyncError] = useState<string | null>(null);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [undoStack, setUndoStack] = useState<UndoEntry[]>([]);
  const [redoStack, setRedoStack] = useState<UndoEntry[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');
  const [todayLocalDate, setTodayLocalDate] = useState<string>('');
  const [clockHHmm, setClockHHmm] = useState<string>('00:00');
  const [swUpdateAvailable, setSwUpdateAvailable] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState(false);
  const [reminderDismissedDate, setReminderDismissedDate] = useState<string | null>(
    null
  );
  const [guestMigration, setGuestMigration] =
    useState<GuestMigrationPreview | null>(null);
  const syncLockRef = useRef(false);
  const syncPendingAgainRef = useRef(false);
  const authOwnerIdRef = useRef<string | null>(null);

  const ownerId = authUser?.id ?? GUEST_OWNER_ID;
  const isGuest = ownerId === GUEST_OWNER_ID;

  const announce = useCallback((msg: string) => {
    setLiveAnnouncement(msg);
  }, []);

  const refreshWorkspace = useCallback(async () => {
    const snap = await loadOwnerWorkspace(ownerId);
    setWorkspace(snap);
    const tz = snap.profile.timezone || DEFAULT_TIMEZONE;
    setTodayLocalDate(getLocalDateString(new Date(), tz));

    if (ownerId === GUEST_OWNER_ID) {
      setSyncStatus('local');
    } else if (snap.conflicts.length > 0) {
      setSyncStatus('conflict');
    } else if (!navigator.onLine && snap.queuedCount > 0) {
      setSyncStatus('offline_pending');
    }
  }, [ownerId]);

  const syncNow = useCallback(async () => {
    if (ownerId === GUEST_OWNER_ID || !supabaseConfigured) {
      setSyncStatus('local');
      return;
    }
    if (syncLockRef.current) {
      syncPendingAgainRef.current = true;
      return;
    }
    syncLockRef.current = true;
    setSyncStatus((prev) => (prev === 'local' ? 'connecting' : 'syncing'));
    setSyncError(null);
    try {
      do {
        syncPendingAgainRef.current = false;
        const res = await runCloudSync(ownerId);
        setSyncStatus(res.status);
        setSyncError(res.errorMessage ?? null);
        if (res.status === 'synced') {
          setLastSyncedAt(new Date().toISOString());
        }
        await refreshWorkspace();
      } while (syncPendingAgainRef.current);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to reach Supabase sync endpoint.';
      const isNetwork = /fetch|network|timeout|abort/i.test(msg);
      setSyncStatus(isNetwork ? 'offline_pending' : 'failed');
      setSyncError(
        isNetwork
          ? 'Offline or unstable network. Changes remain saved locally and will retry automatically.'
          : msg
      );
    } finally {
      syncLockRef.current = false;
      syncPendingAgainRef.current = false;
    }
  }, [ownerId, refreshWorkspace, supabaseConfigured]);

  // Initialize auth listener and initial load
  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function init() {
      setIsOnline(typeof navigator !== 'undefined' ? navigator.onLine : true);
      if (typeof navigator !== 'undefined' && navigator.onLine) {
        fetch('/api/health', { cache: 'no-store' })
          .then((res) => {
            if (active && !res.ok) setIsOnline(false);
          })
          .catch(() => {
            if (active) setIsOnline(false);
          });
      }
      setIsStandalone(
        typeof window !== 'undefined' &&
          (window.matchMedia('(display-mode: standalone)').matches ||
            Boolean((navigator as unknown as { standalone?: boolean }).standalone))
      );

      if (supabase) {
        const { data } = await supabase.auth.getSession();
        const sessionUser = data.session?.user;
        if (active && sessionUser) {
          authOwnerIdRef.current = sessionUser.id;
          setAuthUser({ id: sessionUser.id, email: sessionUser.email ?? null });
          void supabase.auth.getUser().then(({ data: verified, error }) => {
            if (!active) return;
            if (error || !verified.user) {
              const msg = error?.message || '';
              const isNetwork = /fetch|network|timeout|abort/i.test(msg);
              if (isNetwork) return;
              authOwnerIdRef.current = null;
              setAuthUser(null);
            } else {
              authOwnerIdRef.current = verified.user.id;
              setAuthUser({
                id: verified.user.id,
                email: verified.user.email ?? null,
              });
            }
          });
        }
      }
      if (active) {
        setTodayLocalDate(getLocalDateString(new Date(), DEFAULT_TIMEZONE));
        setReady(true);
      }
    }

    void init();

    if (supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!active) return;
        const nextId = session?.user?.id ?? null;
        if (authOwnerIdRef.current !== nextId) {
          authOwnerIdRef.current = nextId;
          setUndoStack([]);
          setRedoStack([]);
          setSyncError(null);
          setLastSyncedAt(null);
          if (!nextId) {
            setGuestMigration(null);
            setSyncStatus('local');
          } else {
            setSyncStatus('connecting');
          }
        }
        if (session?.user) {
          setAuthUser({
            id: session.user.id,
            email: session.user.email ?? null,
          });
        } else {
          setAuthUser(null);
        }
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, []);

  // Mark guest mode initialized once the user enters an active workspace route
  useEffect(() => {
    if (!ready || !isGuest) return;
    if (pathname !== '/' && !pathname.startsWith('/auth')) {
      markGuestInitialized();
    }
  }, [ready, isGuest, pathname]);

  // Load workspace whenever ownerId changes
  useEffect(() => {
    if (!ready) return;
    let active = true;
    async function load() {
      await ensureOwnerSeeded(ownerId, {
        displayName: authUser?.email?.split('@')[0] ?? undefined,
      });
      if (!active) return;
      await refreshWorkspace();

      if (ownerId !== GUEST_OWNER_ID) {
        const preview = await previewGuestMigration(ownerId);
        if (active && preview.hasGuestData) {
          setGuestMigration(preview);
        }
        await syncNow();
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [ready, ownerId, authUser?.email, refreshWorkspace, syncNow]);

  // Apply theme and reduceMotion attributes
  useEffect(() => {
    if (!workspace) return;
    const root = document.documentElement;
    root.setAttribute('data-theme', workspace.profile.theme);
    root.setAttribute(
      'data-reduce-motion',
      workspace.profile.preferences.reduceMotion ? 'true' : 'false'
    );
  }, [workspace]);

  // Midnight rollover & visibility change & online/offline handlers
  useEffect(() => {
    const tz = workspace?.profile.timezone ?? DEFAULT_TIMEZONE;
    const checkDate = () => {
      const now = new Date();
      const next = getLocalDateString(now, tz);
      setTodayLocalDate((prev) => (prev !== next ? next : prev));
      const timeStr = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz,
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      }).format(now);
      setClockHHmm(timeStr);
    };
    checkDate();

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        checkDate();
        if (ownerId !== GUEST_OWNER_ID && navigator.onLine) {
          void syncNow();
        }
      }
    };

    const onOnline = () => {
      setIsOnline(true);
      if (ownerId !== GUEST_OWNER_ID) {
        void syncNow();
      }
    };

    const onOffline = () => {
      setIsOnline(false);
      if (ownerId !== GUEST_OWNER_ID) {
        setSyncStatus((prev) =>
          prev === 'conflict' ? 'conflict' : 'offline_pending'
        );
      }
    };

    const interval = window.setInterval(checkDate, 15_000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [workspace?.profile.timezone, ownerId, syncNow]);

  // Service worker registration & install prompt
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    if (
      'serviceWorker' in navigator &&
      (process.env.NODE_ENV === 'production' ||
        window.location.hostname === 'localhost' ||
        window.location.hostname === '127.0.0.1')
    ) {
      // Register SW only in production builds (avoid stale chunk issues in next dev)
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker
          .register('/sw.js', { scope: '/', updateViaCache: 'none' })
          .then((reg) => {
            router.prefetch('/offline');
            if (reg.waiting) {
              setWaitingWorker(reg.waiting);
              setSwUpdateAvailable(true);
            }
            reg.addEventListener('updatefound', () => {
              const installing = reg.installing;
              if (!installing) return;
              installing.addEventListener('statechange', () => {
                if (
                  installing.state === 'installed' &&
                  navigator.serviceWorker.controller
                ) {
                  setWaitingWorker(installing);
                  setSwUpdateAvailable(true);
                }
              });
            });
          })
          .catch(() => {
            // SW registration error handled silently
          });
      }
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, [router]);

  const applySwUpdate = useCallback(() => {
    if (!waitingWorker) return;
    waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    setSwUpdateAvailable(false);
    navigator.serviceWorker.addEventListener(
      'controllerchange',
      () => {
        window.location.reload();
      },
      { once: true }
    );
  }, [waitingWorker]);

  const triggerPwaInstall = useCallback(async () => {
    if (!installPrompt) return false;
    await installPrompt.prompt();
    const res = await installPrompt.userChoice;
    setInstallPrompt(null);
    return res.outcome === 'accepted';
  }, [installPrompt]);

  const reminderDueBanner = useMemo(() => {
    if (!workspace || !todayLocalDate) return false;
    const { reminderEnabled, reminderTime } = workspace.profile.preferences;
    if (!reminderEnabled || reminderDismissedDate === todayLocalDate) {
      return false;
    }
    return clockHHmm >= reminderTime;
  }, [workspace, reminderDismissedDate, todayLocalDate, clockHHmm]);

  const dismissReminderBanner = useCallback(() => {
    setReminderDismissedDate(todayLocalDate);
  }, [todayLocalDate]);

  const pushUndo = useCallback(
    (label: string, previousLog: DailyLog | null, localDate: string, taskKey: string) => {
      setRedoStack([]);
      setUndoStack((prev) => [
        {
          id: `${Date.now()}-${Math.random()}`,
          label,
          previousLog,
          localDate,
          taskKey,
          createdAt: Date.now(),
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const afterWrite = useCallback(async () => {
    await refreshWorkspace();
    if (ownerId !== GUEST_OWNER_ID && navigator.onLine) {
      void syncNow();
    }
  }, [ownerId, refreshWorkspace, syncNow]);

  const incrementTask = useCallback(
    async (localDate: string, template: TaskTemplate, delta: number) => {
      const { previousLog, nextLog } = await incrementDailyLogDelta({
        ownerId,
        localDate,
        todayLocalDate,
        template,
        delta,
      });
      pushUndo(
        `Updated ${template.title} count`,
        previousLog,
        localDate,
        template.stableTaskKey
      );
      announce(`${template.title} count updated to ${nextLog.actualCount}.`);
      await afterWrite();
    },
    [pushUndo, ownerId, todayLocalDate, announce, afterWrite]
  );

  const setTaskCount = useCallback(
    async (localDate: string, template: TaskTemplate, count: number) => {
      const existing =
        workspace?.dailyLogs.find(
          (l) => l.localDate === localDate && l.taskKey === template.stableTaskKey
        ) ?? null;
      const nextCount = Math.max(0, Math.floor(count));
      pushUndo(
        `Set ${template.title} count`,
        existing,
        localDate,
        template.stableTaskKey
      );
      await upsertDailyLog({
        ownerId,
        localDate,
        todayLocalDate,
        template,
        actualCount: nextCount,
      });
      announce(`${template.title} set to ${nextCount} ${template.unit}.`);
      await afterWrite();
    },
    [workspace?.dailyLogs, pushUndo, ownerId, todayLocalDate, announce, afterWrite]
  );

  const toggleRequirement = useCallback(
    async (localDate: string, template: TaskTemplate, reqId: string) => {
      const { previousLog, nextValue } = await toggleDailyLogRequirement({
        ownerId,
        localDate,
        todayLocalDate,
        template,
        reqId,
      });
      pushUndo(
        `Toggled ${template.title} item`,
        previousLog,
        localDate,
        template.stableTaskKey
      );
      const reqLabel =
        template.requirementSchema.find((r) => r.id === reqId)?.label ?? reqId;
      announce(`${reqLabel} marked ${nextValue ? 'done' : 'incomplete'}.`);
      await afterWrite();
    },
    [pushUndo, ownerId, todayLocalDate, announce, afterWrite]
  );

  const updateTaskMeta = useCallback(
    async (
      localDate: string,
      template: TaskTemplate,
      notes: string,
      evidenceUrl: string | null
    ) => {
      const existing =
        workspace?.dailyLogs.find(
          (l) => l.localDate === localDate && l.taskKey === template.stableTaskKey
        ) ?? null;
      pushUndo(
        `Edited ${template.title} details`,
        existing,
        localDate,
        template.stableTaskKey
      );
      await upsertDailyLog({
        ownerId,
        localDate,
        todayLocalDate,
        template,
        notes,
        evidenceUrl,
      });
      announce(`Saved details for ${template.title}.`);
      await afterWrite();
    },
    [workspace?.dailyLogs, pushUndo, ownerId, todayLocalDate, announce, afterWrite]
  );

  const undoLastTaskAction = useCallback(async () => {
    const [latest, ...rest] = undoStack;
    if (!latest) return;
    setUndoStack(rest);
    const displacedLog = await restoreDailyLogSnapshot(
      ownerId,
      latest.localDate,
      latest.taskKey,
      latest.previousLog
    );
    setRedoStack((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        label: latest.label,
        previousLog: displacedLog,
        localDate: latest.localDate,
        taskKey: latest.taskKey,
        createdAt: Date.now(),
      },
      ...prev.slice(0, 14),
    ]);
    announce(`Undid action: ${latest.label}.`);
    await afterWrite();
  }, [undoStack, ownerId, announce, afterWrite]);

  const redoLastTaskAction = useCallback(async () => {
    const [latest, ...rest] = redoStack;
    if (!latest) return;
    setRedoStack(rest);
    const displacedLog = await restoreDailyLogSnapshot(
      ownerId,
      latest.localDate,
      latest.taskKey,
      latest.previousLog
    );
    setUndoStack((prev) => [
      {
        id: `${Date.now()}-${Math.random()}`,
        label: latest.label,
        previousLog: displacedLog,
        localDate: latest.localDate,
        taskKey: latest.taskKey,
        createdAt: Date.now(),
      },
      ...prev.slice(0, 14),
    ]);
    announce(`Redid action: ${latest.label}.`);
    await afterWrite();
  }, [redoStack, ownerId, announce, afterWrite]);

  const resetDay = useCallback(
    async (localDate: string) => {
      await resetDayLogs(ownerId, localDate);
      announce(`Reset tasks for ${localDate}.`);
      await afterWrite();
    },
    [ownerId, announce, afterWrite]
  );

  const editFutureTarget = useCallback(
    async (params: {
      stableTaskKey: string;
      effectiveFrom: string;
      targetCount: number;
      plannedMinutes: number;
      instruction: string;
    }) => {
      await updateFutureTaskTarget({
        ownerId,
        todayLocalDate,
        ...params,
      });
      announce(`Updated future target starting ${params.effectiveFrom}.`);
      await afterWrite();
    },
    [ownerId, todayLocalDate, announce, afterWrite]
  );

  const addOptionalTask = useCallback(
    async (params: {
      title: string;
      instruction: string;
      mode: TaskMode;
      targetCount: number;
      unit: string;
      plannedMinutes: number;
    }) => {
      await createCustomTask({
        ownerId,
        todayLocalDate,
        ...params,
      });
      announce(`Added optional task ${params.title}.`);
      await afterWrite();
    },
    [ownerId, todayLocalDate, announce, afterWrite]
  );

  const removeOptionalTask = useCallback(
    async (templateId: string) => {
      await archiveCustomTask(ownerId, templateId, todayLocalDate);
      announce('Archived optional task.');
      await afterWrite();
    },
    [ownerId, todayLocalDate, announce, afterWrite]
  );

  const saveFocus = useCallback(
    async (session: FocusSession, expectedRevision: number) => {
      await saveFocusSession(ownerId, session, expectedRevision);
      await afterWrite();
    },
    [ownerId, afterWrite]
  );

  const saveProject = useCallback(
    async (
      input: Omit<Project, 'id' | 'ownerId' | 'revision' | 'createdAt' | 'updatedAt'> & {
        id?: string;
      }
    ) => {
      const saved = await upsertProject(ownerId, input);
      announce(`Saved project ${saved.title}.`);
      await afterWrite();
      return saved;
    },
    [ownerId, announce, afterWrite]
  );

  const saveMilestone = useCallback(
    async (input: {
      id?: string;
      projectId: string;
      title: string;
      status: 'pending' | 'completed';
    }) => {
      await upsertProjectMilestone(ownerId, input);
      await afterWrite();
    },
    [ownerId, afterWrite]
  );

  const logProjectWork = useCallback(
    async (params: {
      projectId: string;
      milestoneId: string | null;
      localDate: string;
      notes: string;
      evidenceUrl: string | null;
      alsoCompleteDevTask?: boolean;
    }) => {
      await addProjectActivity({
        ownerId,
        projectId: params.projectId,
        milestoneId: params.milestoneId,
        localDate: params.localDate,
        notes: params.notes,
        evidenceUrl: params.evidenceUrl,
      });
      if (params.alsoCompleteDevTask && workspace) {
        const devTpl = workspace.taskTemplates.find(
          (t) =>
            t.stableTaskKey === 'development' &&
            t.active &&
            t.effectiveFrom <= params.localDate &&
            (t.effectiveTo === null || params.localDate < t.effectiveTo)
        );
        if (devTpl) {
          await upsertDailyLog({
            ownerId,
            localDate: params.localDate,
            todayLocalDate,
            template: devTpl,
            requirementState: { milestone_completed: true },
            notes: params.notes,
            evidenceUrl: params.evidenceUrl,
          });
        }
      }
      announce('Logged project contribution.');
      await afterWrite();
    },
    [ownerId, workspace, todayLocalDate, announce, afterWrite]
  );

  const saveCommunicationEntry = useCallback(
    async (params: {
      localDate: string;
      topic: string;
      videoUrl: string | null;
      selfAssessment: SelfAssessment;
      notes: string;
    }) => {
      await upsertCommunicationLog({
        ownerId,
        ...params,
      });
      announce('Saved communication practice log.');
      await afterWrite();
    },
    [ownerId, announce, afterWrite]
  );

  const saveBookmarkEntry = useCallback(
    async (input: {
      id?: string;
      seedResourceId?: string | null;
      title: string;
      url: string;
      category: ResourceCategory;
      level: SkillLevel;
      favorite: boolean;
      notes: string;
      archivedAt?: string | null;
    }) => {
      await upsertResourceBookmark(ownerId, input);
      await afterWrite();
    },
    [ownerId, afterWrite]
  );

  const logPracticeOutcome = useCallback(
    async (params: {
      localDate: string;
      category: ResourceCategory;
      title: string;
      url: string | null;
      outcome: 'solved' | 'revisit' | 'attempted';
      notes: string;
    }) => {
      await addPracticeOutcome({ ownerId, ...params });
      await refreshWorkspace();
    },
    [ownerId, refreshWorkspace]
  );

  const updateSettings = useCallback(
    async (
      patch: Partial<Omit<UserProfile, 'ownerId' | 'createdAt' | 'revision'>>
    ) => {
      await updateProfile(ownerId, patch);
      announce('Settings saved.');
      await afterWrite();
    },
    [ownerId, announce, afterWrite]
  );

  const resolveConflict = useCallback(
    async (params: {
      conflict: SyncConflict;
      choice: 'use_cloud' | 'keep_local' | 'merged';
      mergedPayload?: Record<string, unknown>;
    }) => {
      await resolveSyncConflict(params);
      announce('Conflict resolved.');
      await afterWrite();
    },
    [announce, afterWrite]
  );

  const runGuestMigration = useCallback(
    async (
      strategy: 'merge_keep_cloud' | 'merge_prefer_guest',
      clearGuestAfter: boolean
    ) => {
      if (ownerId === GUEST_OWNER_ID) return;
      await migrateGuestToCloud({
        cloudOwnerId: ownerId,
        strategy,
        clearGuestAfter,
      });
      setGuestMigration(null);
      announce('Guest history imported into cloud workspace.');
      await afterWrite();
    },
    [ownerId, announce, afterWrite]
  );

  const dismissGuestMigration = useCallback(() => {
    setGuestMigration(null);
  }, []);

  const signOutCloud = useCallback(
    async (forceClearUnsynced = false) => {
      if (ownerId === GUEST_OWNER_ID) {
        return { blockedByUnsynced: false };
      }
      const db = getDb();
      const pending = await db.queuedMutations
        .where('ownerId')
        .equals(ownerId)
        .count();
      const conflicts = await db.syncConflicts
        .where('ownerId')
        .equals(ownerId)
        .count();

      if ((pending > 0 || conflicts > 0) && !forceClearUnsynced) {
        return { blockedByUnsynced: true };
      }

      const supabase = createClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      await clearOwnerLocalData(ownerId);
      authOwnerIdRef.current = null;
      setAuthUser(null);
      setUndoStack([]);
      setRedoStack([]);
      setSyncError(null);
      setLastSyncedAt(null);
      setGuestMigration(null);
      setSyncStatus('local');
      announce('Signed out and cleared account-private local cache.');
      return { blockedByUnsynced: false };
    },
    [ownerId, announce]
  );

  const value: VoyageContextValue = {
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
    undoStack,
    redoStack,
    liveAnnouncement,
    swUpdateAvailable,
    canInstallPwa: Boolean(installPrompt),
    isStandalone,
    reminderDueBanner,
    guestMigration,
    dismissReminderBanner,
    applySwUpdate,
    triggerPwaInstall,
    refreshWorkspace,
    syncNow,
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
    saveFocus,
    saveProject,
    saveMilestone,
    logProjectWork,
    saveCommunicationEntry,
    saveBookmarkEntry,
    logPracticeOutcome,
    updateSettings,
    resolveConflict,
    runGuestMigration,
    dismissGuestMigration,
    signOutCloud,
  };

  return (
    <VoyageContext.Provider value={value}>
      {children}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
    </VoyageContext.Provider>
  );
}

export function useVoyage(): VoyageContextValue {
  const ctx = useContext(VoyageContext);
  if (!ctx) {
    throw new Error('useVoyage must be used inside VoyageProvider');
  }
  return ctx;
}
