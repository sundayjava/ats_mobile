import mobileAds, { AdsConsent, MaxAdContentRating } from 'react-native-google-mobile-ads';

/**
 * Ads start here, and only here.
 *
 * Google's consent form (UMP) is shown first where the law needs it (the EU,
 * the UK, some US states), and the ads SDK is started only afterwards, and
 * only if the answer allows requesting ads. An ad request made before consent
 * is a policy breach, so nothing else in the app talks to the SDK until
 * `adsReady` says so.
 *
 * Safe to call on every launch: it reuses the saved answer, and the form only
 * appears when there is something to ask. The person can reopen it later from
 * Settings (see `showPrivacyOptions`).
 */
let started: Promise<boolean> | null = null;

/**
 * Starting the ads (the consent check, then the SDK) is real work on the phone's main thread. It waits a
 * couple of frames and a moment more, so the first screen is drawn first and the start never competes
 * with what the person opened the app to see.
 */
const WAIT_AFTER_FIRST_DRAW_MS = 1_500;
const afterFirstDraw = () =>
  new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, WAIT_AFTER_FIRST_DRAW_MS)));
  });

export function startAds(): Promise<boolean> {
  started ??= (async () => {
    await afterFirstDraw();
    try {
      const info = await AdsConsent.gatherConsent();
      if (!info.canRequestAds) return false;

      await mobileAds().setRequestConfiguration({
        // A football site for everyone: nothing stronger than "teen" content.
        maxAdContentRating: MaxAdContentRating.T,
      });
      await mobileAds().initialize();
      return true;
    } catch {
      // No ads is the safe failure. The app carries on without them.
      return false;
    }
  })();
  return started;
}

/** Whether the person has a privacy choice to revisit (required to be offered where the law applies). */
export async function privacyOptionsRequired(): Promise<boolean> {
  try {
    const info = await AdsConsent.getConsentInfo();
    return info.privacyOptionsRequirementStatus === 'REQUIRED';
  } catch {
    return false;
  }
}

export async function showPrivacyOptions(): Promise<void> {
  try {
    await AdsConsent.showPrivacyOptionsForm();
  } catch {
    // The form couldn't open; nothing changes.
  }
}
