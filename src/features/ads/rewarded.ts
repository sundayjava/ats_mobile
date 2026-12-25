import { AdEventType, RewardedAd, RewardedAdEventType } from 'react-native-google-mobile-ads';

import { startAds } from './consent';
import { adUnitId } from './ids';

export type RewardedOutcome = 'earned' | 'dismissed' | 'unavailable';

/** An ad that has not loaded in this long is given up on. */
const LOAD_TIMEOUT_MS = 20_000;

/**
 * Loads and shows one rewarded video. The player's id and the ticket go with it: Google repeats them to our server when the video
 * has been watched, and only then is the reward paid. What this returns is only for the screen to know what to say; it never pays.
 */
export async function showRewarded(userId: string, ticketId: string): Promise<RewardedOutcome> {
  if (!(await startAds())) return 'unavailable';
  return new Promise<RewardedOutcome>((resolve) => {
    const ad = RewardedAd.createForAdRequest(adUnitId('rewarded'), {
      serverSideVerificationOptions: { userId, customData: ticketId },
    });
    let earned = false;
    let settled = false;
    const offs: (() => void)[] = [];
    const finish = (outcome: RewardedOutcome) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      offs.forEach((off) => off());
      resolve(outcome);
    };
    const timer = setTimeout(() => finish('unavailable'), LOAD_TIMEOUT_MS);

    offs.push(ad.addAdEventListener(RewardedAdEventType.LOADED, () => void ad.show().catch(() => finish('unavailable'))));
    offs.push(ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => (earned = true)));
    offs.push(ad.addAdEventListener(AdEventType.CLOSED, () => finish(earned ? 'earned' : 'dismissed')));
    offs.push(ad.addAdEventListener(AdEventType.ERROR, () => finish('unavailable')));
    ad.load();
  });
}
