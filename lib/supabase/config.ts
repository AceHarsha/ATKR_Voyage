export function getSupabaseConfigIssue(): string | null {
  const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || '';
  const rawKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || '';

  if (!rawUrl && !rawKey) {
    return null; // Unconfigured: intentional guest mode
  }
  if (!rawUrl) {
    return 'Missing NEXT_PUBLIC_SUPABASE_URL while NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY is set.';
  }
  if (!rawUrl.startsWith('https://') && !rawUrl.startsWith('http://')) {
    return 'Invalid NEXT_PUBLIC_SUPABASE_URL: URL must start with https:// or http://.';
  }
  if (!rawKey) {
    return 'Missing NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY while NEXT_PUBLIC_SUPABASE_URL is set.';
  }
  if (rawKey.startsWith('sb_secret_') || /service_role/i.test(rawKey)) {
    return 'Unsafe key configured in NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY. Only a browser-safe publishable key is permitted.';
  }
  return null;
}

export function getSupabaseConfig(): {
  url: string | null;
  publishableKey: string | null;
  configured: boolean;
} {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || null;
  const publishableKey =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || null;

  const isValidUrl =
    url !== null &&
    (url.startsWith('https://') || url.startsWith('http://'));
  const isSafeKey =
    publishableKey !== null &&
    !publishableKey.startsWith('sb_secret_') &&
    !/service_role/i.test(publishableKey);

  return {
    url: isValidUrl ? url : null,
    publishableKey: isSafeKey ? publishableKey : null,
    configured: Boolean(isValidUrl && isSafeKey),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

export function getSiteUrl(fallbackOrigin?: string): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  if (fallbackOrigin && /^https?:\/\//i.test(fallbackOrigin)) {
    return fallbackOrigin.replace(/\/+$/, '');
  }
  return 'http://localhost:3000';
}
