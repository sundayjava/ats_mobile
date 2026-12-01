import { useClub } from '@/features/club/store';
import { subscriptionsFor, useNotifyPrefs } from '@/features/notifications/prefs';
import { getPermissionState } from '@/features/notifications/setup';

import { registerDevice, syncSubscriptions } from './register';

/**
 * Keeps the backend's picture of this phone true, without anyone waiting for it.
 *
 * Telling the server (the push token, the permission, the followed club) takes
 * a few network round trips, and nothing on screen depends on the answer. So
 * the screens never wait for it: they carry on at once and this runs behind
 * them, on every launch and right after the person allows notifications.
 * Because it just states how things are now, repeating it is harmless, and a
 * request that failed on a bad connection is simply made again next time.
 */
let running: Promise<void> | null = null;

export function syncDeviceInBackground(): void {
  running ??= (async () => {
    try {
      const state = await getPermissionState();
      if (state !== 'granted') return;

      // The token exists only once allowed; registering first lets the server
      // hold it before the subscriptions are attached to it.
      await registerDevice('GRANTED');
      await syncSubscriptions(subscriptionsFor(useClub.getState().clubs, useNotifyPrefs.getState()));
    } catch {
      // Offline or the server is busy: the next launch repeats it.
    }
  })().finally(() => {
    running = null;
  });
}
