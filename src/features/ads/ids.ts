import { TestIds } from 'react-native-google-mobile-ads';
import { Platform } from 'react-native';

import { IS_PRODUCTION } from '@/config/env';

/**
 * Ad unit IDs.
 *
 * Google's own TEST units are used everywhere except a production build that
 * has real IDs configured. Showing, and above all tapping, real ads while
 * developing can get an AdMob account suspended, so the rule is enforced here
 * once rather than trusted to each screen: real IDs only ever reach a
 * production build.
 *
 * Real IDs come from the build environment (EXPO_PUBLIC_ADMOB_*), set once the
 * AdMob account and ad units exist.
 */
export type AdSlot = 'banner' | 'inline' | 'native' | 'interstitial' | 'rewarded';

const real: Record<AdSlot, string | undefined> = {
  banner: Platform.select({
    android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER,
    ios: process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER,
  }),
  // The bigger ads inside the lists. Its own unit (when one is made in AdMob) lets the two kinds be
  // reported, refreshed and priced separately; until then it uses the banner unit.
  inline: Platform.select({
    android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INLINE ?? process.env.EXPO_PUBLIC_ADMOB_ANDROID_BANNER,
    ios: process.env.EXPO_PUBLIC_ADMOB_IOS_INLINE ?? process.env.EXPO_PUBLIC_ADMOB_IOS_BANNER,
  }),
  native: Platform.select({
    android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_NATIVE,
    ios: process.env.EXPO_PUBLIC_ADMOB_IOS_NATIVE,
  }),
  interstitial: Platform.select({
    android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_INTERSTITIAL,
    ios: process.env.EXPO_PUBLIC_ADMOB_IOS_INTERSTITIAL,
  }),
  // The video the player chooses to watch for dollars in the game.
  rewarded: Platform.select({
    android: process.env.EXPO_PUBLIC_ADMOB_ANDROID_REWARDED,
    ios: process.env.EXPO_PUBLIC_ADMOB_IOS_REWARDED,
  }),
};

const test: Record<AdSlot, string> = {
  banner: TestIds.ADAPTIVE_BANNER,
  inline: TestIds.ADAPTIVE_BANNER,
  native: TestIds.NATIVE,
  interstitial: TestIds.INTERSTITIAL,
  rewarded: TestIds.REWARDED,
};

export function adUnitId(slot: AdSlot): string {
  return IS_PRODUCTION && real[slot] ? real[slot] : test[slot];
}
