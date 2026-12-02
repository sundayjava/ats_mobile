import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';

/** Confetti colours: the brand's red first, then the rest of the pieces. */
const PIECES = [ACCENT, '#f59e0b', '#22c55e', '#3b82f6', '#a855f7'];
const BEAT_MS = 520;

/** One piece of confetti, hopping and tumbling in turn with its neighbours. */
function Piece({ colour, index }: { colour: string; index: number }) {
  const [t] = useState(() => new Animated.Value(0));

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(index * 90),
        Animated.timing(t, { toValue: 1, duration: BEAT_MS, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        Animated.timing(t, { toValue: 0, duration: BEAT_MS, easing: Easing.in(Easing.quad), useNativeDriver: true }),
        Animated.delay((PIECES.length - index) * 90),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [t, index]);

  return (
    <Animated.View
      style={[
        styles.piece,
        {
          backgroundColor: colour,
          borderRadius: index % 2 === 0 ? 5 : 2,
          transform: [
            { translateY: t.interpolate({ inputRange: [0, 1], outputRange: [0, -18] }) },
            { rotate: t.interpolate({ inputRange: [0, 1], outputRange: ['0deg', index % 2 === 0 ? '180deg' : '-180deg'] }) },
          ],
        },
      ]}
    />
  );
}

/** Something is being fetched: a short row of confetti hopping, with an optional line of words. */
export function Loading({ label }: { label?: string }) {
  return (
    <View accessible accessibilityRole="progressbar" accessibilityLabel={label ?? 'Loading'} style={styles.wrap}>
      <View style={styles.row}>
        {PIECES.map((colour, i) => (
          <Piece key={colour} colour={colour} index={i} />
        ))}
      </View>
      {label ? (
        <ThemedText type="small" themeColor="textSecondary">
          {label}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', gap: Spacing.two, paddingVertical: Spacing.five },
  row: { flexDirection: 'row', gap: 8, height: 32, alignItems: 'flex-end' },
  piece: { width: 10, height: 10 },
});
