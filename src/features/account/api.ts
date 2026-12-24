import { api, ApiError } from '@/lib/api';

import { clearTokens, readTokens, saveTokens, type Tokens } from './tokens';

export interface Profile {
  nickname: string;
  countryCode: string | null;
  createdAt: string;
}

export interface Me {
  user: { id: string; firstName: string; email: string; avatar: string | null };
  profile: Profile | null;
}

export type NicknameReason = 'shape' | 'reserved' | 'contact' | 'abuse' | 'taken';

interface LoginResult extends Tokens {
  user: Me['user'];
  profile: Profile | null;
}

/** One refresh at a time: two calls that both find the token stale must not both spend the same refresh token. */
let refreshing: Promise<Tokens | null> | null = null;

async function refreshTokens(): Promise<Tokens | null> {
  refreshing ??= (async () => {
    const current = await readTokens();
    if (!current) return null;
    try {
      const fresh = await api<Tokens>('/game/auth/refresh', { method: 'POST', body: { refreshToken: current.refreshToken } });
      await saveTokens(fresh);
      return fresh;
    } catch (error) {
      // The server said no (expired, revoked, account deleted): the person is signed out. A dropped connection is not "no".
      if (error instanceof ApiError && !error.isNetwork) await clearTokens();
      return null;
    }
  })().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

/** A call that needs the person signed in: sends the access token, and once refreshes it if the server says it has run out. */
export async function authed<T>(path: string, options: { method?: string; body?: unknown } = {}): Promise<T> {
  const tokens = await readTokens();
  if (!tokens) throw new ApiError('Not signed in', 401);

  try {
    return await api<T>(path, { ...options, headers: { Authorization: `Bearer ${tokens.accessToken}` } });
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401) throw error;
    const fresh = await refreshTokens();
    if (!fresh) throw error;
    return api<T>(path, { ...options, headers: { Authorization: `Bearer ${fresh.accessToken}` } });
  }
}

export async function loginWithGoogle(idToken: string): Promise<{ user: Me['user']; profile: Profile | null }> {
  const result = await api<LoginResult>('/game/auth/google', { method: 'POST', body: { idToken } });
  await saveTokens({ accessToken: result.accessToken, refreshToken: result.refreshToken });
  return { user: result.user, profile: result.profile };
}

export const fetchMe = () => authed<Me>('/game/me');

export const checkNickname = (name: string) => authed<{ available: boolean; reason?: NicknameReason }>(`/game/nickname/check?name=${encodeURIComponent(name)}`);

export const createProfile = (nickname: string, countryCode?: string) =>
  authed<Profile>('/game/profile', { method: 'POST', body: { nickname, adult: true, ...(countryCode ? { countryCode } : {}) } });

export const deleteAccountOnServer = () => authed<{ deleted: boolean }>('/game/me', { method: 'DELETE' });

/** Tells the server this phone's session is over. Best effort: the tokens are wiped from the phone either way. */
export async function logoutOnServer(): Promise<void> {
  const tokens = await readTokens();
  if (!tokens) return;
  await api('/game/auth/logout', { method: 'POST', body: { refreshToken: tokens.refreshToken } }).catch(() => undefined);
}
