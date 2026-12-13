'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Cloud,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { useVoyage } from '@/components/providers/VoyageProvider';
import {
  isGuestInitializedFlagSet,
  markGuestInitialized,
} from '@/lib/storage/repository';

export default function LandingPage() {
  const router = useRouter();
  const { ready, authUser, supabaseConfigured } = useVoyage();
  const isReturningUser =
    ready && (Boolean(authUser) || isGuestInitializedFlagSet());

  useEffect(() => {
    if (isReturningUser) {
      router.replace('/dashboard');
    }
  }, [isReturningUser, router]);

  const handleGetStarted = () => {
    markGuestInitialized();
    router.push('/dashboard');
  };

  if (isReturningUser) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--bg-background)] p-6">
        <div className="flex items-center gap-3 text-sm text-[var(--text-secondary)]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/voyage-mark.svg" alt="" className="h-8 w-8 rounded-lg" />
          <span>Opening your ATKR Voyage dashboard…</span>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-dvh bg-[var(--bg-background)] text-[var(--text-primary)]">
      <div className="mx-auto flex max-w-4xl flex-col px-4 py-12 sm:px-6 lg:py-20">
        <header className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/voyage-mark.svg"
              alt="ATKR Voyage mark"
              className="h-10 w-10 rounded-xl"
            />
            <div>
              <p className="text-base font-semibold tracking-tight">ATKR Voyage</p>
              <p className="text-xs text-[var(--text-secondary)]">
                Build Skills. Stay Consistent.
              </p>
            </div>
          </div>

          <Link
            href="/auth"
            className="inline-flex min-h-[44px] items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
          >
            {supabaseConfigured ? 'Sign In' : 'Account / Guest'}
          </Link>
        </header>

        <section className="mt-12 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 sm:p-10">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary)]">
            Personal Learning Operating System
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">
            Nine daily engineering habits, measured with honesty.
          </h1>
          <p className="mt-4 max-w-2xl text-base text-[var(--text-secondary)]">
            Track programming, mathematics, communication, computation structures,
            software development, freeCodeCamp, and Quant/VARC/LRDI aptitude every
            day in your local timezone. Works immediately offline in guest mode, with
            optional multi-device cloud sync.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleGetStarted}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[var(--color-primary-solid)] px-6 py-3 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
            >
              Get Started in Guest Mode
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <Link
              href="/auth"
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] hover:border-[var(--color-primary)]"
            >
              <Cloud className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              {supabaseConfigured
                ? 'Sign in for Cloud Sync'
                : 'Cloud Sync Info'}
            </Link>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3" aria-label="Core capabilities">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <CheckCircle2 className="h-5 w-5 text-[var(--color-success)]" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Strict 9-Task Engine</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Self-reported counts, composite checklists, overachievement tracking,
              and honest zero-baseline streaks.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <WifiOff className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold">Local-First &amp; Installable</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              IndexedDB persistence with PWA install support for Android, iOS, and
              desktop browsers.
            </p>
          </div>
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-5 w-5 text-[var(--color-warning)]" aria-hidden="true" />
              <ShieldCheck className="h-5 w-5 text-[var(--color-success)]" aria-hidden="true" />
            </div>
            <h2 className="mt-3 text-sm font-semibold">Private by Default</h2>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              No trackers, no ads, no public leaderboards. Export or import full
              JSON &amp; CSV backups anytime.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
