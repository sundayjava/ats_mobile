import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { BannerAd, BannerAdSize } from 'react-native-google-mobile-ads';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';

import { startAds } from './consent';
import { adUnitId } from './ids';

/** The tallest an in-list ad may be, so one can't take over the screen. */
const MAX_AD_HEIGHT = 250;

/** Room kept for the ad while it loads, so the list doesn't jump when it appears. */
const RESERVED_HEIGHT = 110;

/**
 * An ad that is one of the list's rows. It is only created when scrolled near
 * (the list draws rows lazily), asks for ads only after consent, is labelled so
 * nobody mistakes it for a match, and takes no space at all if there is no ad
 * to show (no consent, no fill, or ads switched off).
 */
export function ListAd() {
  const { t } = useTranslation();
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
    <View style={styles.wrap} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
        {t('ads.label')}
      </ThemedText>
      <View style={styles.slot}>
        <BannerAd
          unitId={adUnitId('banner')}
          size={BannerAdSize.INLINE_ADAPTIVE_BANNER}
          maxHeight={MAX_AD_HEIGHT}
          onAdFailedToLoad={() => setFailed(true)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingVertical: Spacing.two },
  label: { fontSize: 11, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: Spacing.one },
  slot: { minHeight: RESERVED_HEIGHT, alignItems: 'center', justifyContent: 'center' },
});
