import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View } from 'react-native';

import { ACCENT } from '@/constants/theme';

/**
 * The "clock is still running" sweep under a live minute, as on the website: a half-width segment travelling
 * to and fro along a thin track. Deliberately not a progress bar: a match has no knowable length, so
 * anything that filled toward an end would guess (and lie past 90+4). Its absence means "this number is
 * final for now".
 *
 * Every bar shares ONE animated value, so a whole screen of live matches costs a single native animation
 * (kept cheap for low-end phones), and they all sweep in step. It runs only while some bar is on screen.
 */
const SWEEP_MS = 900;
const sweep = new Animated.Value(0);
let bars = 0;
let loop: Animated.CompositeAnimation | null = null;

function start() {
  bars += 1;
  if (bars === 1) {
    loop = Animated.loop(
      Animated.sequence([
        Animated.timing(sweep, { toValue: 1, duration: SWEEP_MS, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(sweep, { toValue: 0, duration: SWEEP_MS, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
  }
}

function stop() {
  bars -= 1;
  if (bars === 0) {
    loop?.stop();
    loop = null;
    sweep.setValue(0);
  }
}

/** Place it under the minute, in a column as wide as the minute: the track takes that width. */
export function LiveClockBar() {
  const [width, setWidth] = useState(0);
  const [still, setStill] = useState(false);

  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setStill);
  }, []);

  useEffect(() => {
    if (still) return;
    start();
    return stop;
  }, [still]);

  const half = width / 2;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={styles.track}>
      {/* Reduced motion: a still, half-strength bar, as on the website. */}
      {still ? (
        <View style={[styles.segment, { width: '100%', opacity: 0.5 }]} />
      ) : (
        <Animated.View style={[styles.segment, { width: half, transform: [{ translateX: sweep.interpolate({ inputRange: [0, 1], outputRange: [0, half] }) }] }]} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  track: { alignSelf: 'stretch', height: 3, marginTop: 3, borderRadius: 2, overflow: 'hidden', backgroundColor: 'rgba(225, 29, 72, 0.3)' },
  segment: { height: '100%', borderRadius: 2, backgroundColor: ACCENT },
});
