import type { Session, User } from '@supabase/supabase-js';
import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import i18n from '../i18n';
import { supabase } from './supabase';

export interface CommunityProfile {
  id: string;
  display_name: string;
  avatar_emoji: string | null;
  bio: string | null;
}

interface AuthApi {
  configured: boolean;
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: CommunityProfile | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<{ needsConfirmation: boolean }>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  saveProfile: (patch: Partial<Pick<CommunityProfile, 'display_name' | 'avatar_emoji' | 'bio'>>) => Promise<void>;
}

const Ctx = createContext<AuthApi | null>(null);

function notConfigured(): never {
  throw new Error(i18n.t('auth.notConfigured', 'Accounts are not set up in this build yet.'));
}

function friendly(err: { message?: string } | null): Error {
  const m = err?.message ?? '';
  if (/invalid login credentials/i.test(m)) return new Error(i18n.t('auth.badLogin', 'Wrong email or password.'));
  if (/already registered|already exists/i.test(m)) return new Error(i18n.t('auth.exists', 'An account with this email already exists. Sign in instead.'));
  if (/password should be at least/i.test(m)) return new Error(i18n.t('auth.weakPassword', 'Use a password with at least 6 characters.'));
  if (/email not confirmed/i.test(m)) return new Error(i18n.t('auth.notConfirmed', 'Please confirm your email first, then sign in.'));
  if (/network|fetch/i.test(m)) return new Error(i18n.t('ai.network', 'Could not connect. Check your internet connection and try again.'));
  return new Error(m || i18n.t('errors.somethingWrong'));
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [loading, setLoading] = useState(!!supabase);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoading(false);
    });
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const uid = session?.user.id;
    if (!supabase || !uid) {
      setProfile(null);
      return;
    }
    supabase
      .from('profiles')
      .select('id, display_name, avatar_emoji, bio')
      .eq('id', uid)
      .maybeSingle()
      .then(({ data }) => setProfile((data as CommunityProfile) ?? null));
  }, [session?.user.id]);

  const api = useMemo<AuthApi>(
    () => ({
      configured: !!supabase,
      loading,
      session,
      user: session?.user ?? null,
      profile,
      signIn: async (email, password) => {
        if (!supabase) notConfigured();
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw friendly(error);
      },
      signUp: async (email, password, name) => {
        if (!supabase) notConfigured();
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { display_name: name.trim() } },
        });
        if (error) throw friendly(error);
        if (data.user && data.session) {
          await supabase.from('profiles').upsert({ id: data.user.id, display_name: name.trim() || email.split('@')[0] });
        }
        return { needsConfirmation: !data.session };
      },
      signOut: async () => {
        if (!supabase) return;
        await supabase.auth.signOut();
      },
      resetPassword: async (email) => {
        if (!supabase) notConfigured();
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim());
        if (error) throw friendly(error);
      },
      saveProfile: async (patch) => {
        if (!supabase || !session) notConfigured();
        const row = { id: session.user.id, display_name: profile?.display_name ?? '', ...patch };
        const { error } = await supabase.from('profiles').upsert(row);
        if (error) throw friendly(error);
        setProfile((p) => ({ ...(p ?? { id: session.user.id, display_name: '', avatar_emoji: null, bio: null }), ...patch }) as CommunityProfile);
      },
    }),
    [loading, session, profile]
  );

  return <Ctx.Provider value={api}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAuth must be used inside AuthProvider');
  return v;
}
