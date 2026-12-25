import { create } from 'zustand';

import { ApiError } from '@/lib/api';

import { clearLocalGameData } from '@/features/game/local-data';
import { createProfile, deleteAccountOnServer, fetchMe, loginWithGoogle, logoutOnServer, type Me, type Profile } from './api';
import { signInWithGoogle, signOutOfGoogle } from './google';
import { clearTokens, readTokens } from './tokens';

/**
 * Where the person is with their game account:
 * `loading`      - looking at what is saved on the phone
 * `signedOut`    - no account on this phone
 * `needsProfile` - signed in with Google, but has not chosen a nickname yet
 * `ready`        - signed in with a nickname
 */
export type AccountStatus = 'loading' | 'signedOut' | 'needsProfile' | 'ready';

export type SignInOutcome = 'ok' | 'cancelled' | 'unavailable' | 'network' | 'error';

interface AccountState {
  status: AccountStatus;
  user: Me['user'] | null;
  profile: Profile | null;
  restore: () => Promise<void>;
  signIn: () => Promise<SignInOutcome>;
  chooseNickname: (nickname: string, countryCode?: string) => Promise<Profile>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
}

const settled = (user: Me['user'], profile: Profile | null) => ({ user, profile, status: profile ? ('ready' as const) : ('needsProfile' as const) });

export const useAccount = create<AccountState>((set) => ({
  status: 'loading',
  user: null,
  profile: null,

  /** Run once at start: if the phone holds a sign-in, check it with the server; a dropped connection keeps the person signed in. */
  async restore() {
    if (!(await readTokens())) {
      set({ status: 'signedOut', user: null, profile: null });
      return;
    }
    try {
      const me = await fetchMe();
      set(settled(me.user, me.profile));
    } catch (error) {
      if (error instanceof ApiError && !error.isNetwork) {
        await clearTokens();
        set({ status: 'signedOut', user: null, profile: null });
      }
      // Offline: leave the status, and ask again when the screen is opened.
    }
  },

  async signIn() {
    const google = await signInWithGoogle();
    if ('failure' in google) return google.failure;
    try {
      const { user, profile } = await loginWithGoogle(google.idToken);
      set(settled(user, profile));
      return 'ok';
    } catch (error) {
      if (__DEV__) console.warn('[account] sign-in failed', error instanceof ApiError ? `${error.status} ${error.message} ${error.detail ?? ''}` : error);
      return error instanceof ApiError && error.isNetwork ? 'network' : 'error';
    }
  },

  async chooseNickname(nickname, countryCode) {
    const profile = await createProfile(nickname, countryCode);
    set({ profile, status: 'ready' });
    return profile;
  },

  async signOut() {
    await logoutOnServer();
    await clearTokens();
    await signOutOfGoogle();
    set({ status: 'signedOut', user: null, profile: null });
  },

  async deleteAccount() {
    await deleteAccountOnServer();
    await clearLocalGameData();
    await clearTokens();
    await signOutOfGoogle();
    set({ status: 'signedOut', user: null, profile: null });
  },
}));
