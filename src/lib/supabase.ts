import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createStore } from './store';

let client: SupabaseClient | null = null;

export interface AuthState {
  /** loading: mengecek server, off: database belum dikonfigurasi, ready: siap dipakai. */
  status: 'loading' | 'off' | 'ready';
  user: User | null;
}
export const authStore = createStore<AuthState>({ status: 'loading', user: null });

let started = false;
export async function initSupabase(): Promise<void> {
  if (started) return;
  started = true;
  try {
    const res = await fetch('/api/config');
    const cfg = (await res.json()) as { supabase: { url: string; key: string } | null };
    if (!cfg.supabase) throw new Error('not configured');
    const { createClient } = await import('@supabase/supabase-js');
    client = createClient(cfg.supabase.url, cfg.supabase.key);
    const { data } = await client.auth.getSession();
    authStore.set({ status: 'ready', user: data.session?.user ?? null });
    client.auth.onAuthStateChange((_event, session) => {
      authStore.set((prev) =>
        prev.user?.id === session?.user?.id && prev.status === 'ready'
          ? prev
          : { status: 'ready', user: session?.user ?? null }
      );
    });
  } catch {
    authStore.set({ status: 'off', user: null });
  }
}

export function db(): SupabaseClient {
  if (!client) throw new Error('Database belum dikonfigurasi di server.');
  return client;
}

export function requireUser(): User {
  const user = authStore.get().user;
  if (!user) throw new Error('Masuk dulu untuk menyimpan.');
  return user;
}

const AUTH_MESSAGES: Array<[RegExp, string]> = [
  [/invalid login credentials/i, 'Email atau password salah.'],
  [/already registered/i, 'Email ini sudah terdaftar. Pilih Masuk.'],
  [/email not confirmed/i, 'Email belum dikonfirmasi. Buka link di email kamu dulu.'],
  [/password should be at least/i, 'Password minimal 6 karakter.'],
  [/rate limit/i, 'Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.'],
];
const translate = (message: string): string =>
  AUTH_MESSAGES.find(([re]) => re.test(message))?.[1] ?? message;

export async function signIn(email: string, password: string): Promise<void> {
  const { error } = await db().auth.signInWithPassword({ email, password });
  if (error) throw new Error(translate(error.message));
}

/** true = langsung masuk, false = perlu konfirmasi email. */
export async function signUp(email: string, password: string): Promise<boolean> {
  const { data, error } = await db().auth.signUp({
    email,
    password,
    options: { emailRedirectTo: window.location.origin },
  });
  if (error) throw new Error(translate(error.message));
  return data.session !== null;
}

export async function signOut(): Promise<void> {
  await db().auth.signOut();
}
