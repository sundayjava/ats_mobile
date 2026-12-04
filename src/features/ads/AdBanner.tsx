import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { Spacing } from '@/constants/theme';

import { startAds } from './consent';
import { adUnitId } from './ids';

/**
 * The banner above the bottom tabs: the full-width adaptive size (as wide as the screen, about 50 to 90 tall, so it pays better than the small one), and left exactly as
 * the advertiser made it (no background, corners or border of ours). All that is ours is the space
 * around it, which keeps a tap meant for a tab from landing on the ad (Google's policy asks for that).
 *
 * Draws nothing, and takes no space, until an ad has actually loaded, and nothing if none does,
 * so there is never an empty box where an ad was promised.
 */
export function AdBanner() {
  const [allowed, setAllowed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    void startAds().then((ok) => alive && setAllowed(ok));
    return () => {
      alive = false;
    };
  }, []);

  if (!allowed || failed) return null;

  return (
    <View
      style={loaded ? styles.strip : undefined}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <BannerAd
        unitId={adUnitId('banner')}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdLoaded={() => setLoaded(true)}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { alignItems: 'center', paddingTop: Spacing.one, paddingBottom: Spacing.one },
});
