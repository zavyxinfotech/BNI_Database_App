import { createClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const rawKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined)?.trim();

export const supabaseUrl = rawUrl || 'https://nflhvdjsldhejuesmsxb.supabase.co';

export const isSupabaseConfigured = Boolean(
  rawUrl &&
    rawKey &&
    !rawKey.includes('your-supabase')
);

export const supabase = createClient(
  supabaseUrl,
  rawKey || 'missing-publishable-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  }
);
