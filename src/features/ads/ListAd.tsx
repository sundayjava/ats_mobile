import { memo, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

import { startAds } from './consent';
import { LOW_END } from '@/lib/low-end';

import { adUnitId } from './ids';

/**
 * A fixed-size ad (320x100), so the row is the same height before, during and after it loads:
 * the old "inline adaptive" ad changed height once loaded and moved everything under it.
 */
const AD_HEIGHT = 100;

/** An ad is only created once its row has stayed on screen this long, so fast scrolling past it costs nothing. */
const SETTLE_MS = LOW_END ? 900 : 400;

/**
 * An ad that is one of the list's rows. It is only created once its row has been on screen
 * for a moment (an ad is a whole web view: starting one for every row scrolled past is what
 * made the lists stutter), asks for ads only after consent, is labelled so nobody mistakes
 * it for a match, and takes no space at all if there is no ad to show (no consent, no fill,
 * or ads switched off).
 *
 * It is `memo`ed and has no props, so the list's frequent re-draws (live scores) never
 * touch it and never restart the ad.
 */
function ListAdBase() {
  const { t } = useTranslation();
  const [allowed, setAllowed] = useState(false);
  const [settled, setSettled] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    void startAds().then((ok) => alive && setAllowed(ok));
    const timer = setTimeout(() => setSettled(true), SETTLE_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  if (!allowed || failed) return null;

  return (
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {t('ads.label')}
      </ThemedText>
      <View style={styles.slot}>
        {settled && <BannerAd unitId={adUnitId('banner')} size={BannerAdSize.LARGE_BANNER} onAdFailedToLoad={() => setFailed(true)} />}
      </View>
    </View>
  );
}

export const ListAd = memo(ListAdBase);

const styles = StyleSheet.create({
  wrap: { paddingVertical: Spacing.two },
  label: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: Spacing.one },
  slot: { height: AD_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});
