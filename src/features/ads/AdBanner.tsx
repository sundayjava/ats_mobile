import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { Spacing } from '@/constants/theme';

import { startAds } from './consent';
import { adUnitId } from './ids';
import { retryDelayMs } from './retry';

/**
 * The banner above the bottom tabs: the small standard size (320x50), centred, and left exactly as
 * the advertiser made it (no background, corners or border of ours). All that is ours is the space
 * around it, which keeps a tap meant for a tab from landing on the ad (Google's policy asks for that).
 *
 * Draws nothing, and takes no space, until an ad has actually loaded, and nothing if none does,
 * so there is never an empty box where an ad was promised. A failed load is tried again after a pause
 * (see retry.ts): one bad moment at launch must not mean no bottom ad for the whole session.
 */
export function AdBanner() {
  const [allowed, setAllowed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  // How many times it has failed so far: each failure schedules another try (see retry.ts).
  const [failures, setFailures] = useState(0);

  useEffect(() => {
    let alive = true;
    void startAds().then((ok) => alive && setAllowed(ok));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!failed) return;
    const pause = retryDelayMs(failures - 1);
    const timer = setTimeout(() => setFailed(false), pause);
    return () => clearTimeout(timer);
  }, [failed, failures]);

  if (!allowed || failed) return null;

  return (
    <View
      style={loaded ? styles.strip : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <BannerAd
        // From the second failure on, the bigger ads' unit is tried: it is the same kind of banner unit and may be the one with ads to give.
        unitId={adUnitId(failures >= 2 ? 'inline' : 'banner')}
        key={failures}
        size={BannerAdSize.BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => {
          // A refresh that fails leaves the ad already on screen in place: only a first load that fails is retried.
          if (loaded) return;
          setFailures((n) => n + 1);
          setFailed(true);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { alignItems: 'center', paddingTop: Spacing.one, paddingBottom: Spacing.one },
});
