import { useEffect, useState } from 'react';
import { Animated, StyleSheet } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * A slim pulsing bar that holds the place of a highlights video that cannot be shown (not playable in this country,
 * the lookup failed, or the player refused it). It says nothing: no "unavailable" and no error, only that something
 * belongs here.
 */
export function HighlightShimmer() {
  const theme = useTheme();
  const [opacity] = useState(() => new Animated.Value(0.45));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.45, duration: 900, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.bar, { backgroundColor: theme.backgroundElement, opacity }]}
    />
  );
}

const styles = StyleSheet.create({
  bar: { height: 56, borderRadius: 12, marginBottom: Spacing.three },
});
