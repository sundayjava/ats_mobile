import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';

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
const TAGLINE = 'EVERY MATCH. EVERY GOAL.';

// Quick: about a second from the moment the system splash lifts.
const TOTAL_MS = 1100;
const ORBS_IN_MS = 300;
const LOCKUP_DELAY_MS = 60;
const LOCKUP_MS = 460;
const OUT_AT_MS = 760;
const OUT_MS = 340;
/** A long, soft ease-out: quick to start, slow to settle. It is what makes the slide read as smooth. */
const SMOOTH = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Balls drifting in space: each is a glossy sphere (a highlight on one side, a darker rim) of its own size and shape,
 * placed as a share of the screen and carried across it in a line while the splash plays. `v` is how far it travels
 * (in screen widths) from one end of the splash to the other; the bigger ones travel less, which reads as depth.
 */
interface Orb {
  x: number;
  y: number;
  size: number;
  stretch: number;
  rotate: number;
  color: string;
  rim: string;
  opacity: number;
  vx: number;
  vy: number;
}
const ORBS: readonly Orb[] = [
  { x: 0.12, y: 0.14, size: 92, stretch: 1, rotate: 0, color: ACCENT, rim: '#7d0f2a', opacity: 0.95, vx: 0.05, vy: 0.04 },
  { x: 0.84, y: 0.2, size: 46, stretch: 1.35, rotate: -25, color: '#ffffff', rim: '#8d8d96', opacity: 0.85, vx: -0.08, vy: 0.06 },
  { x: 0.7, y: 0.07, size: 22, stretch: 1, rotate: 0, color: '#ff7a95', rim: '#a3183a', opacity: 0.8, vx: -0.12, vy: 0.1 },
  { x: 0.06, y: 0.46, size: 30, stretch: 1.6, rotate: 35, color: '#ff7a95', rim: '#a3183a', opacity: 0.75, vx: 0.14, vy: -0.05 },
  { x: 0.9, y: 0.52, size: 70, stretch: 0.8, rotate: 20, color: ACCENT, rim: '#7d0f2a', opacity: 0.9, vx: -0.05, vy: -0.05 },
  { x: 0.2, y: 0.74, size: 54, stretch: 1.25, rotate: -15, color: '#ffffff', rim: '#8d8d96', opacity: 0.8, vx: 0.09, vy: -0.08 },
  { x: 0.58, y: 0.86, size: 108, stretch: 1, rotate: 0, color: ACCENT, rim: '#7d0f2a', opacity: 0.92, vx: -0.04, vy: -0.03 },
  { x: 0.42, y: 0.93, size: 20, stretch: 1, rotate: 0, color: '#ffffff', rim: '#8d8d96', opacity: 0.7, vx: 0.1, vy: -0.14 },
  { x: 0.93, y: 0.8, size: 34, stretch: 1.5, rotate: 50, color: '#ff7a95', rim: '#a3183a', opacity: 0.8, vx: -0.1, vy: -0.1 },
];

/** One ball: an ellipse shaded like a sphere, lit from the top left. */
function Ball({ orb, id }: { orb: Orb; id: string }) {
  const w = orb.size * orb.stretch;
  const h = orb.size;
  return (
    <Svg width={w} height={h} viewBox="0 0 100 100" preserveAspectRatio="none">
      <Defs>
        <RadialGradient id={id} cx={50} cy={50} r={50} fx={34} fy={30} gradientUnits="userSpaceOnUse">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.95} />
          <Stop offset="0.2" stopColor={orb.color} stopOpacity={1} />
          <Stop offset="0.7" stopColor={orb.color} stopOpacity={0.92} />
          <Stop offset="1" stopColor={orb.rim} stopOpacity={1} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={50} cy={50} rx={50} ry={50} fill={`url(#${id})`} />
    </Svg>
  );
}

/**
 * The splash, finished in the app. The system splash is only a black screen and the ATS mark; once the app is ready
 * it is taken away and this one is underneath, identical, so nothing seems to change. Balls of different sizes and
 * shapes drift across the dark, the mark shrinks and slides to the left while the name and, fainter beneath it, the
 * tagline follow on its right, and the whole screen fades away as the pair grows slightly. It plays once, when the app
 * opens; opening it again from the background shows nothing.
 *
 * Everything is driven on the phone's UI thread, and starts only once the name has been measured, so nothing changes
 * size half way through. With "reduce motion" on in the phone's settings, it is simply removed.
 */
export function AnimatedSplash({ ready }: { ready: boolean }) {
  const { width, height } = useWindowDimensions();
  const [done, setDone] = useState(false);
  const [reduced, setReduced] = useState<boolean | null>(null);
  // How wide the name and tagline turn out to be, measured once, before anything moves.
  const [textWidth, setTextWidth] = useState<number | null>(null);
  const measured = useRef(false);

  // Created once: the values live as long as the splash does.
  const [time] = useState(() => new Animated.Value(0));
  const [orbsIn] = useState(() => new Animated.Value(0));
  const [lockup] = useState(() => new Animated.Value(0));
  const [out] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((value) => alive && setReduced(value));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!ready || reduced !== false || textWidth === null) return;
    const run = Animated.parallel([
      Animated.timing(time, { toValue: 1, duration: TOTAL_MS, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(orbsIn, { toValue: 1, duration: ORBS_IN_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(LOCKUP_DELAY_MS),
        Animated.timing(lockup, { toValue: 1, duration: LOCKUP_MS, easing: SMOOTH, useNativeDriver: true }),
      ]),
      Animated.sequence([
        Animated.delay(OUT_AT_MS),
        Animated.timing(out, { toValue: 1, duration: OUT_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    run.start(({ finished }) => finished && setDone(true));
    return () => run.stop();
  }, [ready, reduced, textWidth, time, orbsIn, lockup, out]);

  const orbs = useMemo(
    () =>
      ORBS.map((orb, i) => ({
        orb,
        id: `ball${i}`,
        left: orb.x * width - (orb.size * orb.stretch) / 2,
        top: orb.y * height - orb.size / 2,
        x: time.interpolate({ inputRange: [0, 1], outputRange: [-orb.vx * width, orb.vx * width] }),
        y: time.interpolate({ inputRange: [0, 1], outputRange: [-orb.vy * width, orb.vy * width] }),
      })),
    [width, height, time],
  );

  // Reduce motion: no splash at all (the system one has already been lifted).
  if (done || reduced) return null;

  // The pair is centred as a whole; at the start the mark alone is at the centre, so the pair is shifted to put it there.
  const shift = (MARK_WIDTH + GAP + (textWidth ?? 0)) / 2 - MARK_WIDTH / 2;
  const markX = lockup.interpolate({ inputRange: [0, 1], outputRange: [shift, 0] });
  const markScale = lockup.interpolate({ inputRange: [0, 1], outputRange: [START_MARK_WIDTH / MARK_WIDTH, 1] });
  const nameOpacity = lockup.interpolate({ inputRange: [0.25, 0.8], outputRange: [0, 1], extrapolate: 'clamp' });
  const taglineOpacity = lockup.interpolate({ inputRange: [0.5, 1], outputRange: [0, 0.5], extrapolate: 'clamp' });
  const textX = lockup.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] });
  const screenOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const groupScale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });

  return (
    <Animated.View pointerEvents="auto" style={[styles.screen, { opacity: screenOpacity }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: orbsIn }]} pointerEvents="none">
        {orbs.map(({ orb, id, left, top, x, y }) => (
          <Animated.View
            key={id}
            style={{
              position: 'absolute',
              left,
              top,
              opacity: orb.opacity,
              transform: [{ translateX: x }, { translateY: y }, { rotate: `${orb.rotate}deg` }],
            }}>
            <Ball orb={orb} id={id} />
          </Animated.View>
        ))}
      </Animated.View>
      <View style={styles.center} pointerEvents="none">
        <Animated.View style={[styles.row, { transform: [{ scale: groupScale }] }]}>
          <Animated.View style={{ transform: [{ translateX: markX }, { scale: markScale }] }}>
            <Image source={require('../../assets/images/splash-mark.png')} style={styles.mark} contentFit="contain" />
          </Animated.View>
          <View
            onLayout={(e) => {
              if (measured.current) return;
              measured.current = true;
              setTextWidth(e.nativeEvent.layout.width);
            }}>
            <Animated.Text numberOfLines={1} style={[styles.name, { opacity: nameOpacity, transform: [{ translateX: textX }] }]}>
              AllTimeScores
            </Animated.Text>
            <Animated.Text numberOfLines={1} style={[styles.tagline, { opacity: taglineOpacity, transform: [{ translateX: textX }] }]}>
              {TAGLINE}
            </Animated.Text>
          </View>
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
  // Small and faint, under the name.
  tagline: { color: '#fff', fontSize: 9.5, fontWeight: '500', letterSpacing: 1.6, marginTop: 1 },
});
