import { registerDevice, syncSubscriptions } from '@/features/device/register';

import { askSystemPermission, getPermissionState } from './setup';
import { nextStep } from './permission';

export type EnableResult = 'enabled' | 'declined' | 'blocked' | 'failed';

/**
 * Turns notifications on, following the permission rules: our own explanation
 * has already been shown (this is only called after a yes to it), the system
 * prompt appears only if the phone will still show it, and a phone that has
 * said no for good is told to use Settings instead of being asked again.
 */
export async function enableNotifications(clubId: number | null): Promise<EnableResult> {
  try {
    let state = await getPermissionState();

    if (nextStep(state) === 'open-settings-offer') return 'blocked';
    if (nextStep(state) === 'show-primer') state = await askSystemPermission();

    if (state !== 'granted') {
      await registerDevice(state === 'undetermined' ? 'UNDETERMINED' : 'DENIED');
      return state === 'denied-final' ? 'blocked' : 'declined';
    }

    // Registered first: the token has to exist on the server before it can join topics.
    await registerDevice('GRANTED');
    await syncSubscriptions(clubId);
    return 'enabled';
  } catch {
    return 'failed';
  }
}
