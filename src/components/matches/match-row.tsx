import { router } from 'expo-router';
import { memo, useEffect, useRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { isClockRunning, statusLabel } from '@/features/matches/status';
import { useLiveClock } from '@/features/matches/useLiveClock';
import { prefetchMatch } from '@/features/match/useMatch';
import { type Fixture, hasStarted } from '@/features/matches/types';

import { Crest } from './crest';
import { LiveClockBar } from './live-clock-bar';

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

const day = (iso: string) => new Date(iso).toLocaleDateString([], { day: 'numeric', month: 'short' });

const LIVE_COLOUR = '#e11d48';

const RESULT_EDGE = { W: '#16a34a', D: '#9ca3af', L: '#dc2626' } as const;

/**
 * One match: kick-off or minute, both clubs with their badges, and the score once it has started.
 * `dated` puts the day above the status, for lists that run over many days (a round, a season);
 * `result` marks a club's own win, draw or loss with a coloured edge.
 */
function MatchRowBase({ fixture, dated = false, result }: { fixture: Fixture; dated?: boolean; result?: 'W' | 'D' | 'L' | null }) {
  const theme = useTheme();
  const clock = useLiveClock(fixture);
  const status = statusLabel(fixture, time, clock.elapsed);
  const started = hasStarted(fixture);
  const score = (n: number | null) => (started ? String(n ?? 0) : '');

  // The match is prefetched only once a finger has rested on the row for a moment. Fired on every touch,
  // a flick through the list would start a request for each row it began on, in the middle of the scroll.
  const rest = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelRest = () => {
    if (rest.current) clearTimeout(rest.current);
    rest.current = null;
  };
  useEffect(() => cancelRest, []);

  return (
    <Pressable
      accessibilityRole="button"
      onPressIn={() => {
        cancelRest();
        rest.current = setTimeout(() => prefetchMatch(fixture.id), 120);
      }}
      onPressOut={cancelRest}
      onPress={() => router.push({ pathname: '/match/[id]', params: { id: String(fixture.id) } })}
      style={[styles.row, { backgroundColor: theme.backgroundElement }, result ? { borderLeftWidth: 4, borderLeftColor: RESULT_EDGE[result] } : null]}
      accessibilityLabel={`${fixture.home.name} ${score(fixture.goals.home)} ${fixture.away.name} ${score(
        fixture.goals.away,
      )}, ${status.text}`}>
      <View style={styles.statusColumn}>
        <View style={styles.statusHug}>
          {dated && (
            <ThemedText type="small" themeColor="textSecondary" style={styles.day} numberOfLines={1}>
              {day(fixture.date)}
            </ThemedText>
          )}
          <ThemedText type="smallBold" style={[styles.status, status.tone === 'live' && { color: LIVE_COLOUR }]} numberOfLines={1}>
            {status.text}
          </ThemedText>
          {isClockRunning(fixture.status.short) && clock.believable && <LiveClockBar />}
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
        <ThemedText type="smallBold" style={styles.digits}>{score(fixture.goals.home)}</ThemedText>
        <ThemedText type="smallBold" style={styles.digits}>{score(fixture.goals.away)}</ThemedText>
      </View>
    </Pressable>
  );
}

export const MatchRow = memo(MatchRowBase);

const styles = StyleSheet.create({
  // Each match is a card of its own: the gap between cards, not a line, is what separates them.
  row: {
    minHeight: 64,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    marginTop: Spacing.two,
    borderRadius: 14,
  },
  statusColumn: { width: 52, alignItems: 'center' },
  // As wide as the minute, so the sweep's track is exactly that wide.
  statusHug: { alignItems: 'center' },
  status: { textAlign: 'center' },
  day: { fontSize: 11, lineHeight: 14, textAlign: 'center' },
  teams: { flex: 1, gap: Spacing.two },
  team: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { flex: 1 },
  // Digits of one width, so a score changing from 1 to 10 does not shift its neighbours.
  digits: { fontVariant: ['tabular-nums'] },
  score: { width: 24, gap: Spacing.two + 6, alignItems: 'center' },
});
