import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from './config';

let browserClient: SupabaseClient | null = null;

export function createClient(): SupabaseClient | null {
  const { url, publishableKey, configured } = getSupabaseConfig();
  if (!configured || !url || !publishableKey) {
    return null;
  }
  if (!browserClient) {
    browserClient = createBrowserClient(url, publishableKey);
  }
  return browserClient;
}
