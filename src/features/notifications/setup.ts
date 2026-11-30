import * as Notifications from 'expo-notifications';
import { AndroidNotificationVisibility } from 'expo-notifications';
import { Linking, Platform } from 'react-native';

import i18n from '@/features/language/i18n';

import { CHANNELS } from './channels';
import { type PermissionState, toState } from './permission';

/**
 * Shows a notification that arrives while the app is open as a banner with the
 * phone's sound, instead of dropping it silently: someone looking at one match
 * still wants to hear that their club scored in another.
 */
export function configureForeground(): void {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/**
 * Creates the channels. Must run before a push token is asked for: on Android
 * 13 and later the system permission prompt does not appear until at least one
 * channel exists.
 */
export async function ensureChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Promise.all(
    Object.values(CHANNELS).map((channel) =>
      Notifications.setNotificationChannelAsync(channel.id, {
        name: i18n.t(`notifications.channels.${channel.key}.name`),
        description: i18n.t(`notifications.channels.${channel.key}.description`),
        importance: channel.importance,
        enableVibrate: channel.vibrate,
        lockscreenVisibility: channel.lockscreenVisible
          ? AndroidNotificationVisibility.PUBLIC
          : AndroidNotificationVisibility.PRIVATE,
        // No `sound` given: the channel plays the phone's own notification sound.
        // (That option names a custom sound FILE bundled with the app; passing
        // 'default' there looks for a file called "default" and fails.)
      }),
    ),
  );
}

export async function getPermissionState(): Promise<PermissionState> {
  return toState(await Notifications.getPermissionsAsync());
}

/** The system prompt. Only call after the person said yes to our own explanation. */
export async function askSystemPermission(): Promise<PermissionState> {
  await ensureChannels();
  return toState(await Notifications.requestPermissionsAsync());
}

export function openPhoneSettings(): Promise<void> {
  return Linking.openSettings();
}
