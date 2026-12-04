import { memo, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { Spacing } from '@/constants/theme';

import { startAds } from './consent';
import { LOW_END } from '@/lib/low-end';

import { adUnitId } from './ids';
import { useIsScrolling } from './scrollActivity';

/**
 * A fixed-size ad (the 300x250 medium rectangle, the standard size that pays most), so the row is the same height before, during and after it loads:
 * the old "inline adaptive" ad changed height once loaded and moved everything under it.
 */
const AD_HEIGHT = 250;

/** An ad is only created once its row has stayed on screen this long, so fast scrolling past it costs nothing. */
const SETTLE_MS = LOW_END ? 900 : 400;

/**
 * An ad that is one of the list's rows. It is only created once its row has been on screen
 * for a moment (an ad is a whole web view: starting one for every row scrolled past is what
 * made the lists stutter), asks for ads only after consent, is left unstyled (the ad is the advertiser's own), and takes no space at all if there is no ad to show (no consent, no fill,
 * or ads switched off).
 *
 * It is `memo`ed and has no props, so the list's frequent re-draws (live scores) never
 * touch it and never restart the ad.
 */
function ListAdBase() {
  const [allowed, setAllowed] = useState(false);
  const [settled, setSettled] = useState(false);
  const [failed, setFailed] = useState(false);
  const scrolling = useIsScrolling();

  useEffect(() => {
    let alive = true;
    void startAds().then((ok) => alive && setAllowed(ok));
    return () => {
      alive = false;
    };
  }, []);

  // The ad is created only once the row has stayed on screen AND the list has been still for a moment:
  // starting a web view in the middle of a scroll is a stall the finger can feel.
  useEffect(() => {
    if (scrolling || settled) return;
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => clearTimeout(timer);
  }, [scrolling, settled]);

  if (!allowed || failed) return null;

  return (
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View style={styles.slot}>
        {settled && <BannerAd unitId={adUnitId('banner')} size={BannerAdSize.MEDIUM_RECTANGLE} onAdFailedToLoad={() => setFailed(true)} />}
      </View>
    </View>
  );
}

export const ListAd = memo(ListAdBase);

const styles = StyleSheet.create({
  wrap: { paddingTop: Spacing.two },
  slot: { height: AD_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});
