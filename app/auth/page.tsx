'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ArrowLeft, Cloud, HardDrive, Mail } from 'lucide-react';
import { useVoyage } from '@/components/providers/VoyageProvider';
import { createClient } from '@/lib/supabase/client';
import { getSupabaseConfigIssue } from '@/lib/supabase/config';
import { markGuestInitialized } from '@/lib/storage/repository';

function AuthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { supabaseConfigured, authUser } = useVoyage();

  const [mode, setMode] = useState<'signin' | 'signup' | 'reset'>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(
    searchParams.get('error')
  );
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const handleGuestContinue = () => {
    markGuestInitialized();
    router.push('/dashboard');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      setErrorMsg(
        getSupabaseConfigIssue() ??
          'Supabase cloud authentication is not configured in this environment.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    setInfoMsg(null);

    try {
      const origin = window.location.origin;
      if (mode === 'signin') {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) throw error;
        router.push('/dashboard');
      } else if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${origin}/auth/callback?next=/dashboard`,
          },
        });
        if (error) throw error;
        if (data.session) {
          router.push('/dashboard');
        } else {
          setInfoMsg(
            'Account created. Check your inbox to verify your email before signing in.'
          );
        }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(
          email.trim(),
          {
            redirectTo: `${origin}/auth/callback?next=/auth/update-password`,
          }
        );
        if (error) throw error;
        setInfoMsg(
          'If an account matches that email, a password reset link has been sent.'
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleOAuth = async () => {
    const supabase = createClient();
    if (!supabase) {
      setErrorMsg(
        getSupabaseConfigIssue() ??
          'Supabase cloud authentication is not configured in this environment.'
      );
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/dashboard`,
      },
    });
    if (error) {
      const msg = error.message || '';
      setErrorMsg(
        /unsupported provider|not enabled/i.test(msg)
          ? 'Google OAuth is not enabled in this Supabase project yet. Sign in with email & password below or enable Google under Supabase Auth -> Providers.'
          : msg
      );
      setBusy(false);
    }
  };

  return (
    <main className="min-h-dvh flex flex-col items-center justify-center bg-[var(--bg-background)] p-4 text-[var(--text-primary)]">
      <div className="w-full max-w-md space-y-4">
        <Link
          href="/dashboard"
          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to App
        </Link>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6">
          <div className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icons/voyage-mark.svg"
              alt="ATKR Voyage mark"
              className="h-9 w-9 rounded-lg"
            />
            <div>
              <h1 className="text-lg font-semibold">ATKR Voyage Account</h1>
              <p className="text-xs text-[var(--text-secondary)]">
                Guest mode works immediately offline; cloud sync is optional.
              </p>
            </div>
          </div>

          {authUser ? (
            <div className="mt-5 space-y-3 rounded-xl border border-[var(--color-success)]/40 bg-[var(--color-success)]/10 p-4 text-sm">
              <p className="font-medium">Signed in as {authUser.email}</p>
              <Link
                href="/dashboard"
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--color-primary-solid)] text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
              >
                Continue to Dashboard
              </Link>
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={handleGuestContinue}
                className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-sm font-semibold hover:border-[var(--color-primary)]"
              >
                <HardDrive className="h-4 w-4 text-[var(--color-primary)]" />
                Continue as Guest (Local IndexedDB)
              </button>

              {!supabaseConfigured ? (
                <div className="mt-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center gap-2 font-semibold text-[var(--text-primary)]">
                    <Cloud className="h-4 w-4 text-[var(--color-warning)]" />
                    {getSupabaseConfigIssue()
                      ? 'Supabase configuration error'
                      : 'Cloud sync not configured on this environment'}
                  </div>
                  <p className="mt-1.5">
                    {getSupabaseConfigIssue() ?? (
                      <>
                        Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and{' '}
                        <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> in{' '}
                        <code>.env.local</code> or Vercel Environment Variables
                        to enable Supabase authentication and multi-device sync.
                      </>
                    )}
                  </p>
                </div>
              ) : (
                <div className="mt-5 border-t border-[var(--border-subtle)] pt-5">
                  <div className="flex gap-1.5" role="tablist">
                    {(
                      [
                        { id: 'signin', label: 'Sign In' },
                        { id: 'signup', label: 'Sign Up' },
                        { id: 'reset', label: 'Reset' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        role="tab"
                        aria-selected={mode === t.id}
                        onClick={() => {
                          setMode(t.id);
                          setErrorMsg(null);
                          setInfoMsg(null);
                        }}
                        className={`min-h-[38px] flex-1 rounded-xl text-xs font-semibold ${
                          mode === t.id
                            ? 'bg-[var(--color-primary-solid)] text-white'
                            : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                    <div>
                      <label htmlFor="auth-email" className="block text-xs font-medium">
                        Email address
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                      />
                    </div>

                    {mode !== 'reset' && (
                      <div>
                        <label htmlFor="auth-password" className="block text-xs font-medium">
                          Password
                        </label>
                        <input
                          id="auth-password"
                          type="password"
                          required
                          minLength={6}
                          autoComplete={
                            mode === 'signin'
                              ? 'current-password'
                              : 'new-password'
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
                        />
                      </div>
                    )}

                    {errorMsg && (
                      <p className="text-xs text-[var(--color-danger)]">
                        {errorMsg}
                      </p>
                    )}
                    {infoMsg && (
                      <p className="text-xs text-[var(--color-success)]">
                        {infoMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[var(--color-primary-solid)] px-4 text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)] disabled:opacity-50"
                    >
                      <Mail className="h-4 w-4" />
                      {mode === 'signin'
                        ? 'Sign In with Email'
                        : mode === 'signup'
                          ? 'Create Cloud Account'
                          : 'Send Password Reset Link'}
                    </button>
                  </form>

                  <div className="mt-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleGoogleOAuth()}
                      className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-medium hover:border-[var(--color-primary)]"
                    >
                      Continue with Google (if enabled in Supabase)
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}

export default function AuthPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-dvh flex items-center justify-center bg-[var(--bg-background)] p-4">
          <p className="text-sm text-[var(--text-secondary)]">Loading…</p>
        </main>
      }
    >
      <AuthContent />
    </Suspense>
  );
}
