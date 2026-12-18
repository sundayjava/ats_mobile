import { memo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Crest } from '@/components/matches/crest';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import type { StandingRow, StandingsGroup } from '@/features/tables/types';
import { formResults, type Result, ZONE_COLOUR, zoneKind } from '@/features/tables/zones';
import { useTheme } from '@/hooks/use-theme';

const ROW_HEIGHT = 48;
const HEADER_HEIGHT = 28;
const LEFT_WIDTH = 168;
const POINTS_WIDTH = 40;

const signed = (n: number) => (n > 0 ? `+${n}` : String(n));

/**
 * The columns that scroll sideways. Points is not among them: it stays pinned at
 * the right edge so the number people read first is never scrolled away.
 */
const STATS: { key: string; label: string; width: number; value: (row: StandingRow) => string }[] = [
  { key: 'played', label: 'P', width: 34, value: (r) => String(r.played) },
  { key: 'win', label: 'W', width: 34, value: (r) => String(r.win) },
  { key: 'draw', label: 'D', width: 34, value: (r) => String(r.draw) },
  { key: 'lose', label: 'L', width: 34, value: (r) => String(r.lose) },
  { key: 'gf', label: 'GF', width: 38, value: (r) => String(r.goalsFor) },
  { key: 'ga', label: 'GA', width: 38, value: (r) => String(r.goalsAgainst) },
  { key: 'gd', label: 'GD', width: 42, value: (r) => signed(r.goalDiff) },
];

const FORM_WIDTH = 108;

const RESULT_COLOUR: Record<Result, string> = { W: '#16a34a', D: '#9ca3af', L: '#dc2626' };

/** Plain Text and Views only: a table has a hundred of these, so none of them looks up the theme on its own. */
const Form = memo(function Form({ form }: { form: string }) {
  return (
    <View style={styles.form}>
      {formResults(form).map((r, i) => (
        <View key={i} style={[styles.formDot, { backgroundColor: RESULT_COLOUR[r] }]}>
          <Text style={styles.formText}>{r}</Text>
        </View>
      ))}
    </View>
  );
});

interface RowProps {
  row: StandingRow;
  followed: boolean;
  line: string;
}

/** The club's place and name. Read by a screen reader as one sentence per row. */
const LeftRow = memo(function LeftRow({ row, followed, line, text, onPress }: RowProps & { text: string; onPress?: (teamId: number) => void }) {
  const kind = zoneKind(row.zone);
  return (
    <Pressable
      disabled={!onPress}
      onPress={() => onPress?.(row.team.id)}
      style={[styles.row, { borderBottomColor: line }, followed && styles.followed]}
      accessible
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${row.rank}. ${row.team.name}, played ${row.played}, won ${row.win}, drawn ${row.draw}, lost ${row.lose}, goal difference ${signed(row.goalDiff)}, ${row.points} points`}>
      <View style={[styles.zone, { backgroundColor: kind ? ZONE_COLOUR[kind] : 'transparent' }]} />
      <Text style={[styles.rank, { color: text }]}>{row.rank}</Text>
      <Crest id={row.team.id} size={22} />
      <Text numberOfLines={1} style={[styles.name, { color: text }]}>
        {row.team.name}
      </Text>
    </Pressable>
  );
});

const StatsRow = memo(function StatsRow({ row, followed, line, muted }: RowProps & { muted: string }) {
  return (
    <View style={[styles.row, { borderBottomColor: line }, followed && styles.followed]}>
      {STATS.map((c) => (
        <Text key={c.key} style={[styles.cell, styles.stat, { width: c.width, color: muted }]}>
          {c.value(row)}
        </Text>
      ))}
      <View style={styles.formBox}>
        <Form form={row.form} />
      </View>
    </View>
  );
});

const PointsRow = memo(function PointsRow({ row, followed, line, text }: RowProps & { text: string }) {
  return (
    <View style={[styles.row, styles.points, { borderBottomColor: line }, followed && styles.followed]}>
      <Text style={[styles.pointsText, { color: text }]}>{row.points}</Text>
    </View>
  );
});

/**
 * One table in three parts that line up row for row: the club on the left, the
 * statistics in the middle (swipe sideways for the rest), and the points pinned
 * on the right. Every row is the same height, which is what keeps the three
 * parts aligned without having to measure anything.
 */
export const StandingTable = memo(function StandingTable({ group, followedIds, onTeamPress }: { group: StandingsGroup; followedIds: ReadonlySet<number>; onTeamPress?: (teamId: number) => void }) {
  const theme = useTheme();
  const line = theme.backgroundSelected;

  return (
    <View style={styles.table}>
      {/* Left: place and club. */}
      <View style={{ width: LEFT_WIDTH }}>
        <View style={styles.headerCell}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.headerLeft}>
            #   Team
          </ThemedText>
        </View>
        {group.rows.map((row) => (
          <LeftRow key={row.team.id} row={row} followed={followedIds.has(row.team.id)} line={line} text={theme.text} onPress={onTeamPress} />
        ))}
      </View>

      {/* Middle: the statistics, swiped sideways. The only part that scrolls horizontally. */}
      <ScrollView
        horizontal
        bounces={false}
        overScrollMode="never"
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        style={styles.scroller}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants">
        <View>
          <View style={[styles.headerCell, styles.rowFlex]}>
            {STATS.map((c) => (
              <ThemedText key={c.key} type="small" themeColor="textSecondary" style={[styles.cell, { width: c.width }]}>
                {c.label}
              </ThemedText>
            ))}
            <ThemedText type="small" themeColor="textSecondary" style={[styles.cell, { width: FORM_WIDTH }]}>
              Form
            </ThemedText>
          </View>
          {group.rows.map((row) => (
            <StatsRow key={row.team.id} row={row} followed={followedIds.has(row.team.id)} line={line} muted={theme.textSecondary} />
          ))}
        </View>
      </ScrollView>

      {/* Right: points, pinned. */}
      <View style={{ width: POINTS_WIDTH }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View style={styles.headerCell}>
          <ThemedText type="small" themeColor="textSecondary" style={styles.cell}>
            Pts
          </ThemedText>
        </View>
        {group.rows.map((row) => (
          <PointsRow key={row.team.id} row={row} followed={followedIds.has(row.team.id)} line={line} text={theme.text} />
        ))}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  table: { flexDirection: 'row' },
  scroller: { flex: 1 },
  headerCell: { height: HEADER_HEIGHT, justifyContent: 'center' },
  rowFlex: { flexDirection: 'row', alignItems: 'center' },
  headerLeft: { paddingLeft: 4 + Spacing.two },
  row: { height: ROW_HEIGHT, flexDirection: 'row', alignItems: 'center', borderBottomWidth: StyleSheet.hairlineWidth },
  followed: { backgroundColor: 'rgba(255, 45, 85, 0.08)' },
  zone: { width: 4, alignSelf: 'stretch', borderRadius: 2, marginRight: Spacing.one },
  // The same face as the app's small text, set here so a row needs no theme lookup of its own.
  rank: { width: 22, textAlign: 'center', fontSize: 14, lineHeight: 20, fontWeight: '500' },
  name: { flex: 1, marginLeft: Spacing.one + 2, fontSize: 16, lineHeight: 24, fontWeight: '500' },
  cell: { textAlign: 'center' },
  stat: { fontSize: 14, lineHeight: 20, fontWeight: '500' },
  formBox: { width: FORM_WIDTH, alignItems: 'center' },
  points: { justifyContent: 'center' },
  pointsText: { fontSize: 14, lineHeight: 20, fontWeight: '700' },
  form: { flexDirection: 'row', gap: 3 },
  formDot: { width: 18, height: 18, borderRadius: 9, alignItems: 'center', justifyContent: 'center' },
  formText: { color: '#fff', fontSize: 10, lineHeight: 12, fontWeight: '700' },
});
