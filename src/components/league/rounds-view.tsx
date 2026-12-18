import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { MatchRow } from '@/components/matches/match-row';
import { Select } from '@/components/player/select';
import { ThemedText } from '@/components/themed-text';
import { ListAd } from '@/features/ads/ListAd';
import { withLongListAd } from '@/features/ads/placement';
import { meetingToFixture } from '@/features/match/meeting';
import type { Meeting } from '@/features/match/types';
import { matchesInRound, roundLabel, roundsOf } from '@/features/league/rounds';
import { useLeagueMatches } from '@/features/league/useLeague';

/** A competition's fixtures or results, one round at a time (the soonest round, or the latest, to start). */
export function RoundsView({ leagueId, kind }: { leagueId: number; kind: 'fixtures' | 'results' }) {
  const { t } = useTranslation();
  const { data, isPending, isError, refetch } = useLeagueMatches(leagueId, true);
  const [picked, setPicked] = useState<string | null>(null);

  const matches = useMemo(() => (data ? (kind === 'fixtures' ? data.upcoming : data.finished) : []), [data, kind]);
  const rounds = useMemo(() => roundsOf(matches, kind === 'fixtures' ? 'soonest-first' : 'latest-first'), [matches, kind]);

  if (isPending) return <Loading />;
  if (isError) return <Retry onPress={() => void refetch()} />;
  if (matches.length === 0) return <ThemedText themeColor="textSecondary">{kind === 'fixtures' ? t('team.noFixtures') : t('league.noResults')}</ThemedText>;

  const round = picked !== null && rounds.includes(picked) ? picked : rounds[0]!;
  const rows = withLongListAd(matchesInRound(matches, round), () => true);

  return (
    <View>
      <Select label={t('league.round')} options={rounds.map((r) => ({ id: r, label: roundLabel(r) }))} value={round} onChange={setPicked} />
      {rows.map((row) => ('type' in row && row.type === 'ad' ? <ListAd key={row.key} /> : <MatchRow key={(row as Meeting).id} fixture={meetingToFixture(row as Meeting)} dated />))}
    </View>
  );
}
