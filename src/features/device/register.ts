import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { getLocales, getCalendars } from 'expo-localization';
import { Platform } from 'react-native';

import { api } from '@/lib/api';

import { getIdentity } from './identity';

/** What a followed club sends by default. The person can change any of it. */
export const DEFAULT_EVENTS = ['goals', 'status', 'cards'] as const;

const appVersion = () => {
  const v = Constants.expoConfig?.version ?? '1.0.0';
  return /^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(v) ? v : '1.0.0';
};

/**
 * Tells the backend about this phone: that it exists, whether it may be sent
 * notifications, and the address to send them to. Safe to repeat on every
 * launch (the backend treats it as "this is who I am now").
 */
export async function registerDevice(permission: 'UNDETERMINED' | 'GRANTED' | 'DENIED'): Promise<{ synced: boolean }> {
  const { installId, secret } = await getIdentity();

  let pushToken: string | null = null;
  if (permission === 'GRANTED' && Platform.OS === 'android') {
    // The address notifications are sent to. Only asked for once allowed.
    pushToken = (await Notifications.getDevicePushTokenAsync()).data as string;
  }

  const result = await api<{ synced?: boolean }>('/mobile/devices', {
    method: 'POST',
    retries: 2,
    body: {
      installId,
      secret,
      platform: Platform.OS === 'ios' ? 'IOS' : 'ANDROID',
      appVersion: appVersion(),
      permission,
      pushToken,
      locale: (getLocales()[0]?.languageCode ?? 'en').toLowerCase(),
      timezone: getCalendars()[0]?.timeZone ?? null,
    },
  });
  return { synced: result.synced === true };
}

/** Makes the backend's list of what this phone follows exactly these clubs' alerts (or nothing). */
export async function syncSubscriptions(clubIds: readonly number[]): Promise<{ synced: boolean }> {
  const { installId, secret } = await getIdentity();
  const result = await api<{ synced?: boolean }>(`/mobile/devices/${installId}/subscriptions`, {
    method: 'PUT',
    retries: 2,
    headers: { 'x-device-secret': secret },
    body: {
      subscriptions: clubIds.map((id) => ({ kind: 'TEAM', targetId: id, events: [...DEFAULT_EVENTS] })),
    },
  });  return { synced: result.synced === true };
}
