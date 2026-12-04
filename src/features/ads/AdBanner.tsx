import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { startAds } from './consent';
import { adUnitId } from './ids';

/**
 * The banner above the bottom tabs: the small standard size (320x50), centred, in a softly rounded frame.
 *
 * Only the strip around the ad can be styled: it is drawn in the theme's own background, so the
 * ad sits on the same colour as the tabs under it, and it leaves a gap above the tabs so a tap
 * meant for a tab can't land on the ad (Google's policy asks for that space). The picture inside
 * the ad is the advertiser's own and is not ours to restyle.
 *
 * Draws nothing, and takes no space, until an ad has actually loaded, and nothing if none does,
 * so there is never an empty box where an ad was promised.
 */
export function AdBanner() {
  const theme = useTheme();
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
      style={[loaded && styles.strip, { backgroundColor: theme.background }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants">
      <View style={styles.frame}>
        <BannerAd
          unitId={adUnitId('banner')}
          size={BannerAdSize.BANNER}
          onAdLoaded={() => setLoaded(true)}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { alignItems: 'center', paddingTop: Spacing.one, paddingBottom: Spacing.one },
  frame: { borderRadius: 8, overflow: 'hidden' },
});
