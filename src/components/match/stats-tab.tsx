import { StyleSheet, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import type { StatRow } from '@/features/match/detail';
import { useTheme } from '@/hooks/use-theme';

type Side = { id: number; name: string };

/**
 * The statistics as the website draws them: both clubs named at the top, then each statistic as its two values at the
 * edges with the label between, and two half-bars that meet in the middle. The home side fills leftwards in the brand
 * colour; the away side fills rightwards in the text colour (dark on light, light on dark), so the two never depend
 * on a club's own colours.
 */
export function StatsTab({ rows, home, away }: { rows: readonly StatRow[]; home: Side | null; away: Side | null }) {
  const theme = useTheme();
  return (
    <View>
      {home && away && (
        <View style={[styles.heading, { borderBottomColor: theme.backgroundSelected }]}>
          <View style={styles.team}>
            <Crest id={home.id} size={20} />
            <ThemedText type="smallBold" numberOfLines={1} style={styles.teamName}>
              {home.name}
            </ThemedText>
          </View>
          <View style={[styles.team, styles.teamAway]}>
            <Crest id={away.id} size={20} />
            <ThemedText type="smallBold" numberOfLines={1} style={styles.teamName}>
              {away.name}
            </ThemedText>
          </View>
        </View>
      )}
      {rows.map((row) => (
        <View key={row.label} accessible accessibilityLabel={`${row.label}: ${row.home} to ${row.away}`} style={styles.row}>
          <View style={styles.numbers}>
            <ThemedText type="smallBold" style={[styles.value, styles.valueHome]}>
              {row.home}
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.label}>
              {row.label}
            </ThemedText>
            <ThemedText type="smallBold" style={[styles.value, styles.valueAway]}>
              {row.away}
            </ThemedText>
          </View>
          <View style={styles.bars}>
            <View style={[styles.half, styles.halfHome, { backgroundColor: theme.backgroundSelected }]}>
              <View style={[styles.fill, { width: `${row.homeShare * 100}%`, backgroundColor: ACCENT }]} />
            </View>
            <View style={[styles.half, { backgroundColor: theme.backgroundSelected }]}>
              <View style={[styles.fill, { width: `${row.awayShare * 100}%`, backgroundColor: theme.text }]} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  heading: { flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.three, paddingBottom: Spacing.three, marginBottom: Spacing.one, borderBottomWidth: StyleSheet.hairlineWidth },
  team: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.one + 2 },
  teamAway: { flexDirection: 'row-reverse' },
  teamName: { flexShrink: 1 },
  row: { paddingVertical: 10 },
  numbers: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', gap: Spacing.three },
  value: { width: 56, fontVariant: ['tabular-nums'] },
  valueHome: { textAlign: 'left' },
  valueAway: { textAlign: 'right' },
  label: { flex: 1, textAlign: 'center', fontSize: 12 },
  bars: { flexDirection: 'row', gap: 4, marginTop: 8 },
  half: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden', flexDirection: 'row' },
  // The home half fills from the middle outwards, so from its right edge.
  halfHome: { justifyContent: 'flex-end' },
  fill: { height: '100%', borderRadius: 3 },
});
