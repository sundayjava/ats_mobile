import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, useWindowDimensions, View } from 'react-native';

import { ACCENT } from '@/constants/theme';
import { LOW_END } from '@/lib/low-end';

/**
 * Whether the app has what it needs to open. Kept outside React state on purpose: setting state in the root layout
 * would re-draw the whole app at the very moment the animation starts.
 */
let appReady = false;
const listeners = new Set<() => void>();
export function markAppReady(): void {
  appReady = true;
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/**
 * The mark as the system splash draws it: its image is 1024 wide with the mark filling 560 of it, shown 300 wide, so
 * the hand-over from one to the other does not jump. It is drawn at that size and only ever scaled DOWN to its place
 * beside the name, so it stays sharp.
 */
const START_MARK_WIDTH = (560 / 1024) * 300;
const START_MARK_HEIGHT = (START_MARK_WIDTH * 300) / 619;
const MARK_WIDTH = 96;
const MARK_HEIGHT = (MARK_WIDTH * 300) / 619;
const GAP = 14;
const NAME_SIZE = 30;
const TAGLINE = 'EVERY MATCH. EVERY GOAL.';

// Quick: about a second from the moment it starts.
/** How long to let the app finish drawing its first screen before the animation starts. */
const SETTLE_MS = LOW_END ? 220 : 120;
const TOTAL_MS = 1000;
const LOCKUP_MS = 460;
const OUT_AT_MS = 680;
const OUT_MS = 320;
/** A long, soft ease-out: quick to start, slow to settle. It is what makes the slide read as smooth. */
const SMOOTH = Easing.bezier(0.16, 1, 0.3, 1);

/**
 * Balls drifting in space, kept deliberately cheap: plain rounded views (no images, no gradients) of different sizes
 * and shapes, each with a pale spot on one side so it reads as a ball. They move only by transform and opacity, which
 * the phone does without the app's own code. `x` and `y` place the centre as a share of the screen; `vx` and `vy`
 * are how far it travels, in screen widths, from one end of the splash to the other.
 */
interface Orb {
  x: number;
  y: number;
  w: number;
  h: number;
  rotate: number;
  color: string;
  opacity: number;
  vx: number;
  vy: number;
}
const ORBS: readonly Orb[] = [
  { x: 0.12, y: 0.14, w: 84, h: 84, rotate: 0, color: ACCENT, opacity: 0.95, vx: 0.05, vy: 0.04 },
  { x: 0.86, y: 0.2, w: 62, h: 40, rotate: -25, color: '#d8d8de', opacity: 0.85, vx: -0.08, vy: 0.06 },
  { x: 0.9, y: 0.54, w: 66, h: 56, rotate: 20, color: ACCENT, opacity: 0.9, vx: -0.05, vy: -0.05 },
  { x: 0.18, y: 0.76, w: 58, h: 44, rotate: -15, color: '#ff7a95', opacity: 0.85, vx: 0.09, vy: -0.08 },
  { x: 0.6, y: 0.88, w: 100, h: 100, rotate: 0, color: ACCENT, opacity: 0.92, vx: -0.04, vy: -0.03 },
  { x: 0.06, y: 0.46, w: 36, h: 22, rotate: 35, color: '#d8d8de', opacity: 0.8, vx: 0.14, vy: -0.05 },
];
/** A slow phone gets the three biggest only. */
const SHOWN = LOW_END ? [0, 2, 4].map((i) => ORBS[i]!) : ORBS;

/** One ball: a coloured oval with a small pale spot toward the top left. */
function Ball({ orb }: { orb: Orb }) {
  return (
    <View style={{ width: orb.w, height: orb.h, borderRadius: Math.max(orb.w, orb.h) / 2, backgroundColor: orb.color }}>
      <View
        style={{
          position: 'absolute',
          left: orb.w * 0.2,
          top: orb.h * 0.16,
          width: orb.w * 0.3,
          height: orb.h * 0.22,
          borderRadius: orb.w,
          backgroundColor: '#fff',
          opacity: 0.55,
        }}
      />
    </View>
  );
}

/**
 * The splash, finished in the app. The system splash is only a black screen and the ATS mark; once the app is ready
 * it is taken away and this one is underneath, identical, so nothing seems to change. Balls of different sizes and
 * shapes drift across the dark, the mark shrinks and slides to the left while the name and, fainter beneath it, the
 * tagline follow on its right, and the whole screen fades away as the pair grows slightly. It plays once, when the app
 * opens; opening it again from the background shows nothing.
 *
 * It waits for the app to settle (the first screen has been drawn) and for the name to be measured, then runs
 * entirely on the phone's UI thread, so nothing in the app can make it stutter. With "reduce motion" on in the
 * phone's settings, it is simply removed.
 */
export function AnimatedSplash() {
  const ready = useSyncExternalStore(subscribe, () => appReady, () => false);
  const { width, height } = useWindowDimensions();
  const [done, setDone] = useState(false);
  const [reduced, setReduced] = useState<boolean | null>(null);
  // Set once the app has finished drawing what it draws on opening.
  const [settled, setSettled] = useState(false);
  // How wide the name and tagline turn out to be, measured once, before anything moves.
  const [textWidth, setTextWidth] = useState<number | null>(null);
  const measured = useRef(false);

  // Created once: the values live as long as the splash does.
  const [time] = useState(() => new Animated.Value(0));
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

  // Not before the app has drawn its first screen: starting while it is still building one is what makes it stagger.
  useEffect(() => {
    if (!ready) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    // Two frames, then a short pause: the first screen's drawing has been handed to the phone by then.
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => (timer = setTimeout(() => setSettled(true), SETTLE_MS))));
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [ready]);

  useEffect(() => {
    if (!settled || reduced !== false || textWidth === null) return;
    const run = Animated.parallel([
      Animated.timing(time, { toValue: 1, duration: TOTAL_MS, easing: Easing.linear, useNativeDriver: true }),
      Animated.timing(lockup, { toValue: 1, duration: LOCKUP_MS, easing: SMOOTH, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(OUT_AT_MS),
        Animated.timing(out, { toValue: 1, duration: OUT_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
      ]),
    ]);
    run.start(({ finished }) => finished && setDone(true));
    return () => run.stop();
  }, [settled, reduced, textWidth, time, lockup, out]);

  const orbs = useMemo(
    () =>
      SHOWN.map((orb, i) => ({
        orb,
        key: `ball${i}`,
        left: orb.x * width - orb.w / 2,
        top: orb.y * height - orb.h / 2,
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
  const markScale = lockup.interpolate({ inputRange: [0, 1], outputRange: [1, MARK_WIDTH / START_MARK_WIDTH] });
  const nameOpacity = lockup.interpolate({ inputRange: [0.25, 0.8], outputRange: [0, 1], extrapolate: 'clamp' });
  const taglineOpacity = lockup.interpolate({ inputRange: [0.5, 1], outputRange: [0, 0.5], extrapolate: 'clamp' });
  const textX = lockup.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] });
  const screenOpacity = out.interpolate({ inputRange: [0, 1], outputRange: [1, 0] });
  const groupScale = out.interpolate({ inputRange: [0, 1], outputRange: [1, 1.06] });
  const orbsOpacity = time.interpolate({ inputRange: [0, 0.25], outputRange: [0, 1], extrapolate: 'clamp' });

  return (
    <Animated.View pointerEvents="auto" style={[styles.screen, { opacity: screenOpacity }]}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: orbsOpacity }]} pointerEvents="none">
        {orbs.map(({ orb, key, left, top, x, y }) => (
          <Animated.View
            key={key}
            renderToHardwareTextureAndroid
            style={{ position: 'absolute', left, top, opacity: orb.opacity, transform: [{ translateX: x }, { translateY: y }, { rotate: `${orb.rotate}deg` }] }}>
            <Ball orb={orb} />
          </Animated.View>
        ))}
      </Animated.View>
      <View style={styles.center} pointerEvents="none">
        <Animated.View style={[styles.row, { transform: [{ scale: groupScale }] }]}>
          {/* The box is the mark's final size; the picture inside is drawn at its starting size and scaled down into it. */}
          <Animated.View style={[styles.markBox, { transform: [{ translateX: markX }] }]}>
            <Animated.View renderToHardwareTextureAndroid style={{ transform: [{ scale: markScale }] }}>
              <Image source={require('../../assets/images/splash-mark.png')} style={styles.mark} contentFit="contain" />
            </Animated.View>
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
  markBox: { width: MARK_WIDTH, height: MARK_HEIGHT, alignItems: 'center', justifyContent: 'center' },
  mark: { width: START_MARK_WIDTH, height: START_MARK_HEIGHT },
  // The app's own face (Archivo, set as every Text's default once its files are loaded), bold, white.
  name: { color: '#fff', fontSize: NAME_SIZE, fontWeight: '700' },
  // Small and faint, under the name.
  tagline: { color: '#fff', fontSize: 9.5, fontWeight: '500', letterSpacing: 1.6, marginTop: 1 },
});
