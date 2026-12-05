import { AndroidImportance } from 'expo-notifications';

/**
 * Android notification channels.
 *
 * A channel is what the person sees in the phone's Settings and what carries
 * the sound, so each kind of alert has its own: someone can silence red cards
 * and keep goals loud, or pick a different sound for goals, using only their
 * phone. No sound file ships with the app; each channel uses the phone's
 * default notification sound, which the person already chose.
 *
 * THE VERSION SUFFIX IS LOAD-BEARING. Android lets an app create a channel
 * but never change its sound or importance afterwards; the only way to change
 * either is a new channel under a new id. So the ids end in `_v1`, and a change
 * to a channel's behaviour means `_v2` here AND in the backend's payloads.
 */
export type ChannelKey = 'goals' | 'goalUpdates' | 'matchStatus' | 'cards' | 'lineups' | 'subs' | 'yellows' | 'news' | 'general';

export interface ChannelSpec {
  id: string;
  key: ChannelKey;
  importance: AndroidImportance;
  vibrate: boolean;
  /** Shows on the lock screen. */
  lockscreenVisible: boolean;
}

export const CHANNELS: Record<ChannelKey, ChannelSpec> = {
  goals: { id: 'goals_v1', key: 'goals', importance: AndroidImportance.HIGH, vibrate: true, lockscreenVisible: true },
  // The scorer's name, replacing a goal alert already shown. Quiet, so replacing it doesn't ring a second time.
  goalUpdates: { id: 'goal_updates_v1', key: 'goalUpdates', importance: AndroidImportance.LOW, vibrate: false, lockscreenVisible: true },
  matchStatus: { id: 'match_status_v1', key: 'matchStatus', importance: AndroidImportance.HIGH, vibrate: true, lockscreenVisible: true },
  cards: { id: 'cards_v1', key: 'cards', importance: AndroidImportance.DEFAULT, vibrate: true, lockscreenVisible: true },
  lineups: { id: 'lineups_v1', key: 'lineups', importance: AndroidImportance.DEFAULT, vibrate: false, lockscreenVisible: true },
  // Quiet: a substitution is worth a line in the shade, not a buzz.
  subs: { id: 'subs_v1', key: 'subs', importance: AndroidImportance.LOW, vibrate: false, lockscreenVisible: true },
  yellows: { id: 'yellows_v1', key: 'yellows', importance: AndroidImportance.LOW, vibrate: false, lockscreenVisible: true },
  news: { id: 'news_v1', key: 'news', importance: AndroidImportance.DEFAULT, vibrate: false, lockscreenVisible: true },
  general: { id: 'general_v1', key: 'general', importance: AndroidImportance.DEFAULT, vibrate: false, lockscreenVisible: true },
};

/** The channel ids, as the backend must name them in a payload. */
export const CHANNEL_IDS = Object.values(CHANNELS).map((c) => c.id);
