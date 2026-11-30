import { StyleSheet, View } from 'react-native';

import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * Grey blocks in the shape of match rows, drawn while the very first list is
 * on its way (the only time there is nothing to show: afterwards the last
 * visit's matches are on the phone). It looks like the page already, instead
 * of a spinner that says "waiting".
 */
export function MatchSkeleton({ rows = 7 }: { rows?: number }) {
  const theme = useTheme();
  const block = { backgroundColor: theme.backgroundElement };

  return (
    <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {Array.from({ length: rows }, (_, i) => (
        <View key={i} style={styles.row}>
          <View style={[styles.status, block]} />
          <View style={styles.teams}>
            <View style={[styles.line, block, { width: i % 2 ? '55%' : '70%' }]} />
            <View style={[styles.line, block, { width: i % 2 ? '70%' : '50%' }]} />
          </View>
          <View style={[styles.score, block]} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, flexDirection: 'row', alignItems: 'center', gap: Spacing.three, paddingVertical: Spacing.two },
  status: { width: 40, height: 14, borderRadius: 7, marginHorizontal: 6 },
  teams: { flex: 1, gap: Spacing.two + 4 },
  line: { height: 14, borderRadius: 7 },
  score: { width: 18, height: 34, borderRadius: 7 },
});
