import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { API_URL } from '@/config/env';
import { useClub } from '@/features/club/store';
import { subscriptionsFor, useNotifyPrefs } from '@/features/notifications/prefs';
import { getPermissionState } from '@/features/notifications/setup';
import { api, ApiError } from '@/lib/api';

import { getIdentity } from './identity';
import { registerDevice, syncSubscriptions } from './register';

export interface Step {
  name: string;
  ok: boolean;
  detail: string;
}

const message = (error: unknown) =>
  error instanceof ApiError && error.detail ? `${error.message}\n${error.detail}` : error instanceof Error ? error.message : String(error);

async function step(name: string, run: () => Promise<string>): Promise<Step> {
  try {
    return { name, ok: true, detail: await run() };
  } catch (error) {
    return { name, ok: false, detail: message(error) };
  }
}

/**
 * Walks the whole notification path one step at a time and reports each, with
 * the real error text where one fails. The normal flow runs these in the
 * background and swallows failures (nothing should interrupt someone reading
 * scores), which is exactly why, when a notification doesn't arrive, this is
 * needed: it says which step broke.
 */
export async function diagnoseNotifications(): Promise<Step[]> {
  const steps: Step[] = [];
  const add = async (name: string, run: () => Promise<string>) => {
    const result = await step(name, run);
    steps.push(result);
    return result;
  };

  await add('Platform', async () => Platform.OS);

  // First, whether this phone can reach the server at all, and how quickly.
  await add('Server reachable', async () => {
    const started = Date.now();
    await api('/mobile/bootstrap?platform=ANDROID&version=1.0.0');
    return `answered in ${Date.now() - started} ms · ${API_URL}`;
  });

  const permission = await add('Permission', async () => await getPermissionState());
  if (!permission.ok || permission.detail !== 'granted') {
    steps.push({ name: 'Stopped', ok: false, detail: 'Notifications are not allowed on this phone yet.' });
    return steps;
  }

  await add('Identity', async () => (await getIdentity()).installId.slice(0, 8) + '…');

  // The step most likely to fail on a build made without the Firebase file.
  const token = await add('Push token from the phone', async () => {
    const t = (await Notifications.getDevicePushTokenAsync()).data as string;
    return `${t.slice(0, 14)}… (${t.length} characters)`;
  });
  if (!token.ok) return steps;

  await add('Registered with the server', async () => {
    const { synced } = await registerDevice('GRANTED');
    return synced ? 'accepted · club alerts connected' : 'accepted · club alerts NOT connected yet (will retry)';
  });

  await add('Clubs sent to the server', async () => {
    const wanted = subscriptionsFor(useClub.getState().clubs, useNotifyPrefs.getState());
    const ids = wanted.map((s) => s.targetId);
    const { synced } = await syncSubscriptions(wanted);
    const list = ids.length ? `following ${ids.join(', ')}` : 'following none';
    if (!synced) throw new Error(`${list} · saved, but Firebase has not joined this phone to the club topics yet`);
    return `${list} · phone joined their alert topics`;
  });

  return steps;
}

/** Asks the server to send a notification to this phone's own token. */
export async function requestTestNotification(): Promise<Step> {
  return step('Test notification', async () => {
    const { installId, secret } = await getIdentity();
    const result = await api<{ sent: boolean }>(`/mobile/devices/${installId}/test`, {
      method: 'POST',
      headers: { 'x-device-secret': secret },
    });
    return result.sent ? 'the server sent it: look in the notification shade' : 'the server tried, Firebase refused it';
  });
}
