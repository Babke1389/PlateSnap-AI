import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';
import { AppState as RNAppState } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

// Loaded lazily so a build without server settings never evaluates the
// Supabase SDK at all. The anon key is public by design; row-level security on
// the server decides what each signed-in user may read and write.
function makeClient(): SupabaseClient | null {
  if (!url || !anonKey) return null;
  require('react-native-url-polyfill/auto');
  const { createClient } = require('@supabase/supabase-js') as typeof import('@supabase/supabase-js');
  const client = createClient(url, anonKey, {
    auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
  });
  RNAppState.addEventListener('change', (state) => {
    if (state === 'active') client.auth.startAutoRefresh();
    else client.auth.stopAutoRefresh();
  });
  return client;
}

export const supabase: SupabaseClient | null = makeClient();

export function isCloudConfigured(): boolean {
  return supabase !== null;
}
