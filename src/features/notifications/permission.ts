/**
 * When and how to ask for permission to send notifications.
 *
 * The system prompt can be shown ONCE: a person who taps "Don't allow" can
 * only be reached again through the phone's Settings. So it is never shown
 * cold. This decides what to do next from what the phone says, and the screens
 * only follow it:
 *
 *   undetermined  -> show our own short explanation first ("primer"); the
 *                    system prompt only follows a yes to that
 *   granted       -> nothing to ask; make sure the device is registered
 *   denied, can ask again (Android, first denial) -> the primer again
 *   denied for good -> never prompt; offer a button that opens Settings, once,
 *                    when the person themselves asks for notifications
 */
export type PermissionState = 'undetermined' | 'granted' | 'denied-can-ask' | 'denied-final';

export type NextStep = 'show-primer' | 'register-device' | 'open-settings-offer';

export function nextStep(state: PermissionState): NextStep {
  switch (state) {
    case 'granted':
      return 'register-device';
    case 'denied-final':
      return 'open-settings-offer';
    default:
      return 'show-primer';
  }
}

/** The shape expo-notifications reports, narrowed to what the decision needs. */
export interface RawPermission {
  granted: boolean;
  canAskAgain: boolean;
  status: string;
}

export function toState(raw: RawPermission): PermissionState {
  if (raw.granted) return 'granted';
  if (raw.status === 'undetermined') return 'undetermined';
  return raw.canAskAgain ? 'denied-can-ask' : 'denied-final';
}
