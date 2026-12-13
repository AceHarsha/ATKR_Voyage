import Link from 'next/link';

export default function AuthCodeErrorPage() {
  return (
    <main className="min-h-dvh flex items-center justify-center bg-[var(--bg-background)] p-4 text-[var(--text-primary)]">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
        <h1 className="text-lg font-semibold">Authentication Link Expired</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          We could not verify that sign-in or confirmation link. Request a fresh
          link or continue using local Guest Mode.
        </p>
        <div className="flex gap-2">
          <Link
            href="/auth"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--color-primary-solid)] text-xs font-semibold text-white hover:bg-[var(--color-primary-solid-hover)]"
          >
            Back to Sign In
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-xs font-medium"
          >
            Continue Offline / Guest
          </Link>
        </div>
      </div>
    </main>
  );
}
