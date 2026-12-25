import { useEffect, useId, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

import { outfitById } from './outfits';
import { useGame } from './store';

/** How the referee looks. Each one is the same head with another face (and a card or a whistle). */
export type Mood = 'idle' | 'whistle' | 'yellow' | 'red' | 'cheer' | 'point';

const SKIN = '#f0c29a';
const SKIN_SHADE = '#d9a679';
const HAIR = '#2b2118';
const MOUTH = '#7a2d2d';

/**
 * The referee's head in a small circle, so he can stand beside a line of text without taking over the screen.
 * Drawn from the same artwork as the full referee (head, collar and whistle only).
 */
export function RefereeFace({ mood = 'idle', size = 44, outfit }: { mood?: Mood; size?: number; outfit?: string }) {
  const worn = useGame((s) => s.outfit);
  const kit = outfitById(outfit ?? worn);
  const id = useId().replace(/\W/g, '');
  const stern = mood === 'yellow' || mood === 'red';
  const card = mood === 'yellow' ? '#ffd21f' : mood === 'red' ? '#e5322d' : null;

  return (
    <View style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="70 20 100 100">
        <Defs>
          <ClipPath id={`clip${id}`}>
            <Circle cx={120} cy={70} r={50} />
          </ClipPath>
          <LinearGradient id={`bg${id}`} x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#7cc47a" />
            <Stop offset="1" stopColor="#3f8f48" />
          </LinearGradient>
        </Defs>
        <G clipPath={`url(#clip${id})`}>
          <Rect x={70} y={20} width={100} height={100} fill={`url(#bg${id})`} />
          {/* shoulders and collar */}
          <Path d="M66 124 q8 -26 54 -28 q46 2 54 28 z" fill={kit.shirt} />
          <Path d="M98 98 l22 24 l22 -24" fill={SKIN} stroke={kit.collar} strokeWidth={5} strokeLinejoin="round" />
          <Path d="M104 112 q16 30 32 0" stroke="#9aa3ad" strokeWidth={2} fill="none" />
          {/* neck, ears, head */}
          <Rect x={109} y={90} width={22} height={22} rx={8} fill={SKIN_SHADE} />
          <Ellipse cx={89} cy={74} rx={5} ry={8} fill={SKIN_SHADE} />
          <Ellipse cx={151} cy={74} rx={5} ry={8} fill={SKIN_SHADE} />
          <Ellipse cx={120} cy={70} rx={31} ry={35} fill={SKIN} />
          <Path d="M88 62 q4 -34 32 -34 q28 0 32 34 q-8 -16 -32 -16 q-24 0 -32 16 z" fill={HAIR} />
          {/* brows, eyes, nose */}
          <Path
            d={
              stern ? 'M101 62 l14 4 M139 62 l-14 4' : mood === 'cheer' ? 'M101 60 q7 -6 14 0 M139 60 q-7 -6 -14 0' : 'M101 64 q7 -4 14 0 M139 64 q-7 -4 -14 0'
            }
            stroke={HAIR}
            strokeWidth={3}
            fill="none"
            strokeLinecap="round"
          />
          <Circle cx={108} cy={74} r={3.6} fill="#1b1b1b" />
          <Circle cx={132} cy={74} r={3.6} fill="#1b1b1b" />
          <Path d="M120 78 q-3 8 0 10 q3 1 5 0" stroke={SKIN_SHADE} strokeWidth={2.4} fill="none" strokeLinecap="round" />
          {/* mouth */}
          {mood === 'whistle' ? (
            <G>
              <Ellipse cx={120} cy={97} rx={6} ry={5} fill={MOUTH} />
              <Rect x={112} y={92} width={16} height={9} rx={4} fill="#c0c6cc" stroke="#6c7480" strokeWidth={1} />
            </G>
          ) : stern ? (
            <Path d="M110 99 h20" stroke={MOUTH} strokeWidth={3} strokeLinecap="round" />
          ) : mood === 'cheer' ? (
            <Path d="M104 94 q16 18 32 0 z" stroke={MOUTH} strokeWidth={3} fill="#fff" strokeLinejoin="round" />
          ) : (
            <Path d="M108 96 q12 9 24 0" stroke={MOUTH} strokeWidth={3} fill="none" strokeLinecap="round" />
          )}
        </G>
        <Circle cx={120} cy={70} r={49} fill="none" stroke="rgba(0,0,0,0.25)" strokeWidth={2} />
      </Svg>
      {card ? <View style={[styles.cardBadge, { backgroundColor: card, width: size * 0.3, height: size * 0.42 }]} /> : null}
    </View>
  );
}

/** Letters shown so far: the referee "talks". The same text typed again (a countdown ticking) does not start over. */
export function useTypewriter(text: string, key: string, speedMs = 22): string {
  const [shown, setShown] = useState({ key, count: 0 });
  const count = shown.key === key ? shown.count : 0;

  useEffect(() => {
    if (count >= text.length) return;
    const id = setTimeout(() => setShown({ key, count: count + 1 }), speedMs);
    return () => clearTimeout(id);
  }, [count, text.length, key, speedMs]);

  return text.slice(0, Math.min(count, text.length));
}

/**
 * The referee beside what he says. The bubble keeps one height whatever the words, so nothing around it moves while he talks.
 */
export function RefereeStrip({ mood, text, lineKey, action }: { mood: Mood; text: string; lineKey: string; action?: React.ReactNode }) {
  const theme = useTheme();
  const shown = useTypewriter(text, lineKey);

  return (
    <View style={styles.strip}>
      <RefereeFace mood={mood} size={48} />
      <View style={[styles.bubble, { backgroundColor: theme.backgroundElement }]}>
        <View style={[styles.tail, { borderRightColor: theme.backgroundElement }]} />
        {/* The full text sits invisible underneath so the bubble is already its final size. */}
        <ThemedText type="small" style={styles.ghost} numberOfLines={3}>
          {text}
        </ThemedText>
        <ThemedText type="small" style={styles.live} numberOfLines={3} accessibilityLabel={text}>
          {shown}
        </ThemedText>
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  strip: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, height: 84 },
  bubble: { flex: 1, borderRadius: 14, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, justifyContent: 'center', minHeight: 56 },
  tail: {
    position: 'absolute',
    left: -7,
    top: 20,
    width: 0,
    height: 0,
    borderTopWidth: 7,
    borderBottomWidth: 7,
    borderRightWidth: 8,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
  },
  ghost: { opacity: 0 },
  live: { position: 'absolute', left: Spacing.three, right: Spacing.three, top: 0, bottom: 0, textAlignVertical: 'center', justifyContent: 'center' },
  cardBadge: { position: 'absolute', right: -2, bottom: -2, borderRadius: 3, borderWidth: 1, borderColor: 'rgba(0,0,0,0.4)', transform: [{ rotate: '12deg' }] },
});
