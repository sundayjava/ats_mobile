import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { getLocales, getCalendars } from 'expo-localization';
import { Platform } from 'react-native';

import { useNotifyPrefs } from '@/features/notifications/prefs';
import { api } from '@/lib/api';

import { getIdentity } from './identity';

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
      breakingNews: useNotifyPrefs.getState().breakingNews,
    },
  });
  return { synced: result.synced === true };
}

/** Makes the backend's list of what this phone is subscribed to exactly `subscriptions` (or nothing). */
export async function syncSubscriptions(
  subscriptions: readonly { kind: 'TEAM' | 'MATCH'; targetId: number; events: readonly string[] }[],
): Promise<{ synced: boolean }> {
  const { installId, secret } = await getIdentity();
  const result = await api<{ synced?: boolean }>(`/mobile/devices/${installId}/subscriptions`, {
    method: 'PUT',
    retries: 2,
    headers: { 'x-device-secret': secret },
    body: { subscriptions: subscriptions.map((s) => ({ ...s, events: [...s.events] })) },
  });
  return { synced: result.synced === true };
}
