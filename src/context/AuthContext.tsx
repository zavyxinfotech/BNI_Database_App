import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Profile } from '../types/crm';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  isAdmin: boolean;
  signIn: (identifier: string, password: string) => Promise<{ error?: string }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error || !data) {
      setProfile(null);
      return null;
    }

    if (!data.active) {
      await supabase.auth.signOut();
      setSession(null);
      setProfile(null);
      return null;
    }

    setProfile(data as Profile);
    return data as Profile;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (session?.user?.id) {
      await fetchProfile(session.user.id);
    }
  }, [fetchProfile, session?.user?.id]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setLoading(false);
      return;
    }

    let mounted = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      if (data.session?.user) {
        await fetchProfile(data.session.user.id);
      }
      if (mounted) setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      if (event === 'SIGNED_OUT' || !nextSession?.user) {
        setProfile(null);
        setLoading(false);
        return;
      }
      await fetchProfile(nextSession.user.id);
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [fetchProfile]);

  const signIn = useCallback(
    async (mobileInput: string, password: string): Promise<{ error?: string }> => {
      const trimmed = mobileInput.trim();
      if (!trimmed || !password) {
        return { error: 'Please enter your registered mobile number and password.' };
      }

      if (trimmed.includes('@')) {
        return { error: 'Please sign in with your registered mobile number.' };
      }

      const normalizedDigits = trimmed.replace(/\D/g, '');
      if (normalizedDigits.length < 8 || normalizedDigits.length > 15) {
        return { error: 'Please enter a valid mobile number (8–15 digits).' };
      }

      // First try the member-login Edge Function (maps mobile number to Auth user securely)
      const { data: fnData, error: fnError } = await supabase.functions.invoke('member-login', {
        body: { identifier: normalizedDigits, password },
      });

      if (!fnError && fnData?.session) {
        const { error: setSessionErr } = await supabase.auth.setSession({
          access_token: fnData.session.access_token,
          refresh_token: fnData.session.refresh_token,
        });
        if (setSessionErr) {
          return { error: 'Could not establish session. Please try again.' };
        }
        return {};
      }

      if (fnError) {
        // Check if Edge Function returned a structured HTTP error (400/401/403)
        const ctx = (fnError as { context?: Response }).context;
        if (ctx && typeof ctx.json === 'function') {
          const status = ctx.status;
          try {
            const errBody = (await ctx.json()) as { error?: string; code?: string };
            if (status !== 404 && errBody?.error) {
              return { error: errBody.error };
            }
          } catch {
            // ignore JSON parse failure and fall through
          }
        }
      } else if (fnData?.error) {
        return { error: fnData.error as string };
      }

      // Fallback only when member-login Edge Function is not deployed (404) or unreachable
      const fallbackEmail = `${normalizedDigits}@member.bnitycoon.local`;

      const { data: directData, error: directErr } = await supabase.auth.signInWithPassword({
        email: fallbackEmail,
        password,
      });

      if (directErr || !directData.user) {
        return { error: 'Invalid mobile number or password.' };
      }

      const loadedProfile = await fetchProfile(directData.user.id);
      if (!loadedProfile) {
        return { error: 'Your account is inactive or missing a member profile. Contact Admin.' };
      }

      return {};
    },
    [fetchProfile]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        isAdmin: profile?.role === 'admin' && profile.active,
        signIn,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
