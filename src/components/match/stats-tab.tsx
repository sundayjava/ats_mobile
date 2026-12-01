import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { StatRow } from '@/features/match/detail';
import { useTheme } from '@/hooks/use-theme';

/** Each statistic as two numbers with a bar showing the split. */
export function StatsTab({ rows }: { rows: readonly StatRow[] }) {
  const theme = useTheme();
  return (
    <View style={styles.wrap}>
      {rows.map((row) => (
        <View key={row.label} accessible accessibilityLabel={`${row.label}: ${row.home} to ${row.away}`}>
          <View style={styles.numbers}>
            <ThemedText type="smallBold">{row.home}</ThemedText>
            <ThemedText type="small" themeColor="textSecondary">
              {row.label}
            </ThemedText>
            <ThemedText type="smallBold">{row.away}</ThemedText>
          </View>
          <View style={[styles.bar, { backgroundColor: theme.backgroundElement }]}>
            <View style={[styles.fill, { flex: Math.max(row.homeShare, 0.02), backgroundColor: ACCENT }]} />
            <View style={{ flex: Math.max(1 - row.homeShare, 0.02) }} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  numbers: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  bar: { height: 6, borderRadius: 3, flexDirection: 'row', overflow: 'hidden' },
  fill: { borderRadius: 3 },
});
