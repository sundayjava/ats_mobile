import { Image } from 'expo-image';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Rect, Stop } from 'react-native-svg';

import { ACCENT } from '@/constants/theme';

/**
 * The mark as the system splash draws it: its image is 1024 wide with the mark filling 560 of it, shown 300 wide, so
 * the hand-over from one to the other does not jump. It then settles to its smaller size beside the name.
 */
const START_MARK_WIDTH = (560 / 1024) * 300;
const MARK_WIDTH = 96;
const MARK_HEIGHT = Math.round((MARK_WIDTH * 300) / 619);
const GAP = 14;
const NAME_SIZE = 30;

const GLOW_IN_MS = 480;
const LOCKUP_DELAY_MS = 160;
const LOCKUP_MS = 600;
const HOLD_MS = 380;
const OUT_MS = 440;

/**
 * The splash, finished in the app. The system splash is only a black screen and the ATS mark; once the app is ready
 * it is taken away and this one is underneath, identical, so nothing seems to change. Then a soft glow of the brand
 * colour rises in the corner, the mark shrinks and slides to the left and the name follows on its right, and the
 * whole screen fades away as the pair grows slightly and dissolves with it. It plays once, when the app opens;
 * opening it again from the background shows nothing.
 *
 * With "reduce motion" on in the phone's settings, it is simply removed.
 */
export function AnimatedSplash({ ready }: { ready: boolean }) {
  const { width, height } = useWindowDimensions();
  const [done, setDone] = useState(false);
  // Created once: the values live as long as the splash does.
  const [glow] = useState(() => new Animated.Value(0));
  const [lockup] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(0));
  // How wide the name turns out to be, to know how far the mark starts from its place.
  const [nameWidth, setNameWidth] = useState(190);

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
            Animated.sequence([
              Animated.delay(LOCKUP_DELAY_MS),
              Animated.timing(lockup, { toValue: 1, duration: LOCKUP_MS, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
            ]),
          ]),
          Animated.delay(HOLD_MS),
          Animated.timing(out, { toValue: 1, duration: OUT_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        ]);
        running.start(({ finished }) => finished && !stopped && setDone(true));
      });

    return () => {
      stopped = true;
      running?.stop();
    };
  }, [ready, glow, lockup, out]);

  if (done) return null;

  // The pair is centred as a whole; at the start the mark alone is at the centre, so the pair is shifted to put it there.
  const shift = (MARK_WIDTH + GAP + nameWidth) / 2 - MARK_WIDTH / 2;
  const markX = lockup.interpolate({ inputRange: [0, 1], outputRange: [shift, 0] });
  const markScale = lockup.interpolate({ inputRange: [0, 1], outputRange: [START_MARK_WIDTH / MARK_WIDTH, 1] });
  const nameOpacity = lockup.interpolate({ inputRange: [0.3, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const nameX = lockup.interpolate({ inputRange: [0, 1], outputRange: [-18, 0] });
  const screenOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const groupScale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.1] });

  return (
    <Animated.View pointerEvents="auto" style={[styles.screen, { opacity: screenOpacity }]}>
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
        <Animated.View style={[styles.row, { transform: [{ scale: groupScale }] }]}>
          <Animated.View style={{ transform: [{ translateX: markX }, { scale: markScale }] }}>
            <Image source={require('../../assets/images/splash-mark.png')} style={styles.mark} contentFit="contain" />
          </Animated.View>
          <Animated.Text
            numberOfLines={1}
            onLayout={(e) => setNameWidth(e.nativeEvent.layout.width)}
            style={[styles.name, { opacity: nameOpacity, transform: [{ translateX: nameX }] }]}>
            AllTimeScores
          </Animated.Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { ...StyleSheet.absoluteFill, backgroundColor: '#000', zIndex: 1000, elevation: 1000 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: GAP },
  mark: { width: MARK_WIDTH, height: MARK_HEIGHT },
  // The app's own face (Archivo, set as every Text's default once its files are loaded), bold, white.
  name: { color: '#fff', fontSize: NAME_SIZE, fontWeight: '700' },
});
