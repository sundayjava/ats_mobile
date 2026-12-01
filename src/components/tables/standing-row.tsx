import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { StandingRow as Row } from '@/features/tables/types';
import { ZONE_COLOUR, zoneKind } from '@/features/tables/zones';
import { useTheme } from '@/hooks/use-theme';

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/** One club in a table: its place (with the colour of what the place means), badge, name, played, goal difference and points. */
function StandingRowBase({ row, followed }: { row: Row; followed: boolean }) {
  const theme = useTheme();
  const kind = zoneKind(row.zone);

  return (
    <View
      style={[styles.row, { borderBottomColor: theme.backgroundSelected }, followed && styles.followed]}
      accessible
      accessibilityLabel={`${row.rank}. ${row.team.name}, played ${row.played}, goal difference ${signed(row.goalDiff)}, ${row.points} points`}>
      <View style={[styles.zone, { backgroundColor: kind ? ZONE_COLOUR[kind] : 'transparent' }]} />
      <ThemedText type="small" style={styles.rank}>
        {row.rank}
      </ThemedText>
      <Crest id={row.team.id} size={24} />
      <ThemedText numberOfLines={1} style={styles.name}>
        {row.team.name}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.num}>
        {row.played}
      </ThemedText>
      <ThemedText type="small" themeColor="textSecondary" style={styles.gd}>
        {signed(row.goalDiff)}
      </ThemedText>
      <ThemedText type="smallBold" style={styles.pts}>
        {row.points}
      </ThemedText>
    </View>
  );
}

export const StandingRow = memo(StandingRowBase);

export const COLUMNS = StyleSheet.create({
  rank: { width: 22, textAlign: 'center' },
  num: { width: 28, textAlign: 'center' },
  gd: { width: 36, textAlign: 'center' },
  pts: { width: 32, textAlign: 'center' },
});

const styles = StyleSheet.create({
  row: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: Spacing.two, borderBottomWidth: StyleSheet.hairlineWidth },
  followed: { backgroundColor: 'rgba(255, 45, 85, 0.08)' },
  zone: { width: 4, alignSelf: 'stretch', borderRadius: 2 },
  rank: COLUMNS.rank,
  name: { flex: 1 },
  num: COLUMNS.num,
  gd: COLUMNS.gd,
  pts: COLUMNS.pts,
});
