import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ACCENT } from '@/constants/theme';

/** The logo, as wide as the system splash draws it, so the hand-over from one to the other does not jump. */
const LOGO_WIDTH = 300;

const GLOW_IN_MS = 520;
const HOLD_MS = 320;
const OUT_MS = 460;

/**
 * The splash, finished in the app. The system splash is only a black screen and the logo; once the app is ready it
 * is taken away and this one is underneath, identical, so nothing seems to change. Then a soft glow of the brand
 * colour rises in the corner, the logo eases up a little, and the whole screen fades away as the logo grows slightly
 * and dissolves with it. It plays once, when the app opens; opening it again from the background shows nothing.
 *
 * With "reduce motion" on in the phone's settings, it is simply removed.
 */
export function AnimatedSplash({ ready }: { ready: boolean }) {
  const { width, height } = useWindowDimensions();
  const [done, setDone] = useState(false);
  // Created once: the values live as long as the splash does.
  const [glow] = useState(() => new Animated.Value(0));
  const [logo] = useState(() => new Animated.Value(0));
  const [screen] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!ready) return;
    let stopped = false;
    let running: Animated.CompositeAnimation | null = null;

    void AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduced) => {
        if (stopped) return;
        if (reduced) {
          setDone(true);
          return;
        }
        running = Animated.sequence([
          Animated.parallel([
            Animated.timing(glow, { toValue: 1, duration: GLOW_IN_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }),
            Animated.timing(logo, { toValue: 1, duration: GLOW_IN_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
          ]),
          Animated.delay(HOLD_MS),
          Animated.parallel([
            Animated.timing(screen, { toValue: 0, duration: OUT_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
            Animated.timing(logo, { toValue: 2, duration: OUT_MS, easing: Easing.in(Easing.cubic), useNativeDriver: true }),
          ]),
        ]);
        running.start(({ finished }) => finished && !stopped && setDone(true));
      });

    return () => {
      stopped = true;
      running?.stop();
    };
  }, [ready, glow, logo, screen]);

  if (done) return null;

  // 0 -> 1: eases up from a little smaller; 1 -> 2: grows a little more as it fades with the screen.
  const scale = logo.interpolate({ inputRange: [0, 1, 2], outputRange: [0.94, 1, 1.12] });

  return (
    <Animated.View pointerEvents="auto" style={[styles.screen, { opacity: screen }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: glow }]}>
        <Svg width={width} height={height}>
          <Defs>
            <RadialGradient id="corner" cx={0} cy={0} rx={width * 1.05} ry={width * 1.05} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={ACCENT} stopOpacity={0.55} />
              <Stop offset="0.45" stopColor={ACCENT} stopOpacity={0.16} />
              <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
            </RadialGradient>
            <RadialGradient id="floor" cx={width * 0.6} cy={height} rx={width * 0.9} ry={height * 0.22} gradientUnits="userSpaceOnUse">
              <Stop offset="0" stopColor={ACCENT} stopOpacity={0.2} />
              <Stop offset="1" stopColor={ACCENT} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect x={0} y={0} width={width} height={height} fill="url(#corner)" />
          <Ellipse cx={width * 0.6} cy={height} rx={width * 0.9} ry={height * 0.22} fill="url(#floor)" />
        </Svg>
      </Animated.View>
      <View style={styles.center} pointerEvents="none">
        <Animated.View style={{ transform: [{ scale }] }}>
          <Image source={require('../../assets/images/splash-icon.png')} style={styles.logo} contentFit="contain" />
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: '#000', zIndex: 1000, elevation: 1000 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  logo: { width: LOGO_WIDTH, height: LOGO_WIDTH },
});
