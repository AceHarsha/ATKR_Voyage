'use client';

import React, { useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BarChart3,
  BookMarked,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  FolderGit2,
  Home,
  Menu,
  Mic,
  RefreshCw,
  Settings,
  Timer,
  UserCircle2,
  X,
} from 'lucide-react';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { SyncStatusBadge } from '@/components/ui/StatusBadge';

const SyncModals = dynamic(
  () => import('@/components/sync/SyncModals').then((m) => m.SyncModals),
  { ssr: false }
);

const PRIMARY_NAV = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/tasks', label: 'Tasks', icon: CheckSquare },
  { href: '/resources', label: 'Resources', icon: BookMarked },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/settings', label: 'Profile', icon: UserCircle2 },
];

const SECONDARY_NAV = [
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/projects', label: 'Project Lab', icon: FolderGit2 },
  { href: '/communication', label: 'Communication Lab', icon: Mic },
  { href: '/focus', label: 'Focus Mode', icon: Timer },
];

const ALL_DESKTOP_NAV = [
  { href: '/dashboard', label: 'Dashboard', icon: Home },
  { href: '/tasks', label: 'Daily Mission', icon: CheckSquare },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays },
  { href: '/resources', label: 'Resource Hub', icon: BookMarked },
  { href: '/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/projects', label: 'Project Lab', icon: FolderGit2 },
  { href: '/communication', label: 'Communication Lab', icon: Mic },
  { href: '/focus', label: 'Focus Mode', icon: Timer },
  { href: '/settings', label: 'Profile & Settings', icon: Settings },
];

export function AppShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const {
    workspace,
    isGuest,
    authUser,
    isOnline,
    syncStatus,
    syncNow,
    swUpdateAvailable,
    applySwUpdate,
    reminderDueBanner,
    dismissReminderBanner,
  } = useVoyage();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const queuedCount = workspace?.queuedCount ?? 0;

  return (
    <div className="min-h-dvh flex bg-[var(--bg-background)] text-[var(--text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[var(--color-primary-solid)] focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to main content
      </a>

      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className={`hidden lg:flex flex-col shrink-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] transition-[width] duration-150 ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[var(--border-subtle)] px-4">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 overflow-hidden font-semibold tracking-tight text-[var(--text-primary)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/voyage-mark.svg"
              alt="ATKR Voyage mark"
              className="h-8 w-8 shrink-0 rounded-lg"
            />
            {!sidebarCollapsed && (
              <span className="truncate text-base">ATKR Voyage</span>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            aria-label={
              sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'
            }
            className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3 overflow-y-auto">
          {ALL_DESKTOP_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex min-h-[44px] items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[var(--color-primary)]/15 text-[var(--color-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-[var(--border-subtle)] p-3">
          {!sidebarCollapsed ? (
            <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
              <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                {workspace?.profile.displayName ?? 'Voyager'}
              </p>
              <p className="truncate text-xs text-[var(--text-secondary)]">
                {isGuest ? 'Guest Mode (Local)' : authUser?.email ?? 'Cloud Account'}
              </p>
              {isGuest && (
                <Link
                  href="/auth"
                  className="mt-2 inline-flex min-h-[36px] items-center text-xs font-medium text-[var(--color-primary)] hover:underline"
                >
                  Sign in for cloud sync →
                </Link>
              )}
            </div>
          ) : (
            <Link
              href={isGuest ? '/auth' : '/settings'}
              title={isGuest ? 'Sign in' : 'Profile'}
              className="flex min-h-[44px] items-center justify-center rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <UserCircle2 className="h-5 w-5" />
            </Link>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="safe-pt sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur">
          <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Link
                href="/dashboard"
                className="flex shrink-0 items-center gap-2 lg:hidden"
                aria-label="ATKR Voyage Home"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/icons/voyage-mark.svg"
                  alt=""
                  className="h-8 w-8 rounded-lg"
                />
              </Link>
              <div className="min-w-0">
                <h1 className="truncate text-lg font-semibold tracking-tight text-[var(--text-primary)] sm:text-xl">
                  {title}
                </h1>
                {subtitle && (
                  <p className="truncate text-xs text-[var(--text-secondary)]">
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {actions}
              <div className="hidden sm:block">
                <SyncStatusBadge
                  status={syncStatus}
                  isOnline={isOnline}
                  queuedCount={queuedCount}
                  isGuest={isGuest}
                  onSyncClick={() => void syncNow()}
                />
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                aria-expanded={mobileMenuOpen}
                aria-label="Open modules menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)] lg:hidden"
              >
                {mobileMenuOpen ? (
                  <X className="h-5 w-5" />
                ) : (
                  <Menu className="h-5 w-5" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Modules Drawer */}
          {mobileMenuOpen && (
            <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-3 lg:hidden">
              <div className="mb-3 flex items-center justify-between">
                <SyncStatusBadge
                  status={syncStatus}
                  isOnline={isOnline}
                  queuedCount={queuedCount}
                  isGuest={isGuest}
                  onSyncClick={() => void syncNow()}
                />
                {isGuest && (
                  <Link
                    href="/auth"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-xs font-medium text-[var(--color-primary)]"
                  >
                    Cloud Sign In →
                  </Link>
                )}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium ${
                        active
                          ? 'border-[var(--color-primary)] bg-[var(--color-primary)]/10 text-[var(--color-primary)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}
        </header>

        {/* Main Content */}
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-5 pb-24 sm:px-6 lg:pb-8"
        >
          {swUpdateAvailable && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-primary)]/40 bg-[var(--color-primary)]/10 px-4 py-3 text-sm"
            >
              <span>
                A new version of ATKR Voyage is ready. Your saved and pending data will
                stay safe.
              </span>
              <button
                type="button"
                onClick={applySwUpdate}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--color-primary-solid)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Update now
              </button>
            </div>
          )}

          {reminderDueBanner && (
            <div
              role="status"
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-warning)]/40 bg-[var(--color-warning)]/10 px-4 py-3 text-sm"
            >
              <span>
                Daily study reminder ({workspace?.profile.preferences.reminderTime}{' '}
                {workspace?.profile.timezone}): keep your ATKR Voyage streak moving.
              </span>
              <div className="flex items-center gap-2">
                <Link
                  href="/tasks"
                  className="inline-flex min-h-[36px] items-center rounded-xl bg-[var(--color-primary-solid)] px-3 py-1 text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
                >
                  Open Tasks
                </Link>
                <button
                  type="button"
                  onClick={dismissReminderBanner}
                  className="inline-flex min-h-[36px] items-center rounded-xl border border-[var(--border-subtle)] px-3 py-1 text-xs text-[var(--text-secondary)]"
                >
                  Dismiss
                </button>
              </div>
            </div>
          )}

          <SyncModals />
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="safe-pb fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1 pt-1">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[11px] font-medium ${
                  active
                    ? 'text-[var(--color-primary)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="truncate max-w-full">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
