import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { adUnitId } from './ids';
import { startAds } from './consent';

/**
 * An anchored banner. Draws nothing until ads are allowed, and nothing if the
 * ad fails to load, so it never leaves an empty box where an ad was promised.
 */
export function AdBanner() {
  const [allowed, setAllowed] = useState(false);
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
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <BannerAd
        unitId={adUnitId('banner')}
        size={BannerAdSize.ANCHORED_ADAPTIVE_BANNER}
        onAdFailedToLoad={() => setFailed(true)}
      />
    </View>
  );
}
