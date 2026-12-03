import { router } from 'expo-router';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ACCENT, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isClockRunning, statusLabel } from '@/features/matches/status';
import { prefetchMatch } from '@/features/match/useMatch';
import { type Fixture, hasStarted } from '@/features/matches/types';

import { Crest } from './crest';
import { LiveClockBar } from './live-clock-bar';

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const LIVE_COLOUR = '#e11d48';

/** One match: kick-off or minute, both clubs with their badges, and the score once it has started. */
function MatchRowBase({ fixture, highlight, divider }: { fixture: Fixture; highlight?: boolean; divider?: boolean }) {
  const theme = useTheme();
  const status = statusLabel(fixture, time);
  const started = hasStarted(fixture);
  const score = (n: number | null) => (started ? String(n ?? 0) : '');

  return (
    <Pressable
      accessibilityRole="button"
      onPressIn={() => prefetchMatch(fixture.id)}
      onPress={() => router.push({ pathname: '/match/[id]', params: { id: String(fixture.id) } })}
      style={[
        styles.row,
        highlight && styles.highlight,
        divider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.backgroundSelected },
      ]}
      accessibilityLabel={`${fixture.home.name} ${score(fixture.goals.home)} ${fixture.away.name} ${score(
        fixture.goals.away,
      )}, ${status.text}`}>
      <View style={styles.statusColumn}>
        <View style={styles.statusHug}>
          <ThemedText type="smallBold" style={[styles.status, status.tone === 'live' && { color: LIVE_COLOUR }]} numberOfLines={1}>
            {status.text}
          </ThemedText>
          {isClockRunning(fixture.status.short) && <LiveClockBar />}
        </View>
      </View>
      <View style={styles.teams}>
        <View style={styles.team}>
          <Crest id={fixture.home.id} />
          <ThemedText numberOfLines={1} style={styles.name}>
            {fixture.home.name}
          </ThemedText>
        </View>
        <View style={styles.team}>
          <Crest id={fixture.away.id} />
          <ThemedText numberOfLines={1} style={styles.name}>
            {fixture.away.name}
          </ThemedText>
        </View>
      </View>
      <View style={styles.score}>
        <ThemedText type="smallBold">{score(fixture.goals.home)}</ThemedText>
        <ThemedText type="smallBold">{score(fixture.goals.away)}</ThemedText>
      </View>
    </Pressable>
  );
}

export const MatchRow = memo(MatchRowBase);

const styles = StyleSheet.create({
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
  },
  highlight: { borderLeftWidth: 3, borderLeftColor: ACCENT, paddingLeft: Spacing.two },
  statusColumn: { width: 52, alignItems: 'center' },
  // As wide as the minute, so the sweep's track is exactly that wide.
  statusHug: { alignItems: 'center' },
  status: { textAlign: 'center' },
  teams: { flex: 1, gap: Spacing.two },
  team: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { flex: 1 },
  score: { width: 24, gap: Spacing.two + 6, alignItems: 'center' },
});
