import { syncDeviceInBackground } from '@/features/device/background';
import { registerDevice } from '@/features/device/register';

import { nextStep } from './permission';
import { askSystemPermission, getPermissionState } from './setup';

export type EnableResult = 'enabled' | 'declined' | 'blocked' | 'failed';

/**
 * Turns notifications on, following the permission rules: our own explanation
 * has already been shown (this is only called after a yes to it), the system
 * prompt appears only if the phone will still show it, and a phone that has
 * said no for good is told to use Settings instead of being asked again.
 *
 * It returns as soon as the person has answered the phone's prompt. Telling the
 * server (token, subscriptions) happens behind the screen: see background.ts.
 */
export async function enableNotifications(): Promise<EnableResult> {
  try {
    let state = await getPermissionState();

    if (nextStep(state) === 'open-settings-offer') return 'blocked';
    if (nextStep(state) === 'show-primer') state = await askSystemPermission();

    if (state === 'granted') {
      syncDeviceInBackground();
      return 'enabled';
    }

    // A refusal is told to the server too (so it never expects a token), also behind the screen.
    void registerDevice(state === 'undetermined' ? 'UNDETERMINED' : 'DENIED').catch(() => undefined);
    return state === 'denied-final' ? 'blocked' : 'declined';
  } catch {
    return 'failed';
  }
}
