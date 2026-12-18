import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View } from 'react-native';

import { Loading } from '@/components/loading';
import { LeagueFilter, resultFor, Retry } from '@/components/match/h2h-tab';
import { MatchRow } from '@/components/matches/match-row';
import { LeagueLogo } from '@/components/matches/league-logo';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { withLongListAd } from '@/features/ads/placement';
import { meetingToFixture } from '@/features/match/meeting';
import type { Meeting } from '@/features/match/types';
import { useTeamSeason } from '@/features/team/useTeam';
import { useTheme } from '@/hooks/use-theme';

const PAGE = 20;

type Flat = { type: 'head'; key: string; league: Meeting['league'] } | { type: 'match'; key: string; match: Meeting };

/** Matches grouped under their competition, in the order given. */
function groupByCompetition(matches: readonly Meeting[]) {
  const groups = new Map<number, { league: Meeting['league']; matches: Meeting[] }>();
  for (const m of matches) {
    const g = groups.get(m.league.id) ?? { league: m.league, matches: [] };
    g.matches.push(m);
    groups.set(m.league.id, g);
  }
  return [...groups.values()];
}

/**
 * A club's fixtures or results for the season, in every competition: filtered by competition from a
 * dropdown, grouped under the competition's name, twenty at a time. Both tabs share one request.
 */
export function SeasonMatches({ teamId, league: from, kind }: { teamId: number; league: number | null; kind: 'fixtures' | 'results' }) {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useTeamSeason(teamId, from, true);
  const [league, setLeague] = useState<number | null>(null);
  const [all, setAll] = useState(false);

  if (isPending) return <Loading />;
  if (isError) return <Retry onPress={() => void refetch()} />;

  const matches = kind === 'fixtures' ? data.upcoming : data.finished;
  if (matches.length === 0) return <ThemedText themeColor="textSecondary">{kind === 'fixtures' ? t('team.noFixtures') : t('team.noResults')}</ThemedText>;

  const chosen = league !== null && matches.some((m) => m.league.id === league) ? league : null;
  const filtered = matches.filter((m) => chosen === null || m.league.id === chosen);
  const limited = !all && filtered.length > PAGE;
  const shown = limited ? filtered.slice(0, PAGE) : filtered;

  // Competition headings and matches in one flat list, so a long one can take an ad inside it.
  const flat: Flat[] = groupByCompetition(shown).flatMap((g): Flat[] => [
    { type: 'head', key: `h-${g.league.id}`, league: g.league },
    ...g.matches.map((match): Flat => ({ type: 'match', key: `m-${match.id}`, match })),
  ]);
  const rows = withLongListAd(flat, (r) => r.type === 'match');

  // Wins, draws and defeats across every result in the chosen competition (not only the twenty on screen).
  const results = filtered.map((m) => resultFor(m, teamId));
  const tally = [
    [t('team.wins'), results.filter((r) => r === 'W').length, '#16a34a'],
    [t('team.draws'), results.filter((r) => r === 'D').length, theme.textSecondary],
    [t('team.losses'), results.filter((r) => r === 'L').length, '#dc2626'],
  ] as const;

  return (
    <View style={styles.wrap}>
      <LeagueFilter minLeagues={1} matches={matches} selected={chosen} onSelect={(id) => { setLeague(id); setAll(false); }} />
      {kind === 'results' && (
        <View style={styles.tally}>
          {tally.map(([label, n, colour]) => (
            <View key={label} style={[styles.box, { backgroundColor: theme.backgroundElement }]}>
              <ThemedText style={[styles.big, { color: colour }]}>{n}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {label}
              </ThemedText>
            </View>
          ))}
        </View>
      )}

      <View>
      {rows.map((row) =>
        row.type === 'ad' ? (
          <ListAd key={row.key} />
        ) : row.type === 'head' ? (
          <View key={row.key} style={styles.head}>
            <LeagueLogo id={row.league.id} size={18} />
            <ThemedText type="smallBold" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
              {row.league.name}
            </ThemedText>
          </View>
        ) : (
          <MatchRow key={row.key} fixture={meetingToFixture(row.match)} dated result={kind === 'results' ? resultFor(row.match, teamId) : undefined} />
        ),
      )}
      </View>
      {limited && (
        <Pressable accessibilityRole="button" onPress={() => setAll(true)} style={[styles.more, { borderColor: theme.backgroundSelected }]}>
          <ThemedText type="smallBold">{t('team.showMore', { count: filtered.length - PAGE })}</ThemedText>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.three },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.two },
  tally: { flexDirection: 'row', gap: Spacing.two },
  box: { flex: 1, borderRadius: 12, padding: Spacing.three, alignItems: 'center', gap: 2 },
  big: { fontSize: 26, lineHeight: 32, fontWeight: '700' },
  more: { alignSelf: 'center', minHeight: 40, borderWidth: 1, borderRadius: 20, paddingHorizontal: Spacing.four, justifyContent: 'center' },
});
