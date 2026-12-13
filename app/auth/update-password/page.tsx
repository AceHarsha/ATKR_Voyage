'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = createClient();
    if (!supabase) {
      setError('Supabase is not configured.');
      return;
    }
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    if (err) {
      setError(err.message);
      return;
    }
    setStatus('Password updated. Redirecting to dashboard…');
    setTimeout(() => router.push('/dashboard'), 1200);
  };

  return (
    <main className="min-h-dvh flex items-center justify-center bg-[var(--bg-background)] p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6"
      >
        <h1 className="text-lg font-semibold">Set New Password</h1>
        <div>
          <label htmlFor="new-pw" className="block text-xs font-medium">
            New password (minimum 6 characters)
          </label>
          <input
            id="new-pw"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="mt-1 w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-sm"
          />
        </div>
        {error && <p className="text-xs text-[var(--color-danger)]">{error}</p>}
        {status && <p className="text-xs text-[var(--color-success)]">{status}</p>}
        <button
          type="submit"
          className="min-h-[44px] w-full rounded-xl bg-[var(--color-primary-solid)] text-sm font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
        >
          Update Password
        </button>
      </form>
    </main>
  );
}
