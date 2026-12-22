import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { View } from 'react-native';

import { Loading } from '@/components/loading';
import { StandingTable } from '@/components/tables/standing-table';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { useStandings } from '@/features/tables/useStandings';

/** The competition's table with the two teams of this match marked. */
export function TableTab({ leagueId, teamIds, enabled }: { leagueId: number; teamIds: readonly number[]; enabled: boolean }) {
  const { t } = useTranslation();
  const { data, isPending, isError } = useStandings(leagueId);
  const groups = (data ?? []).filter((g) => g.rows.length > 0);
  if (!enabled) return null;
  if (groups.length === 0) {
    if (isPending) return <Loading />;
    return <ThemedText themeColor="textSecondary">{isError ? t('matches.error') : t('match.noTable')}</ThemedText>;
  }
  const marked = new Set(teamIds);
  return (
    <View style={{ gap: Spacing.three }}>
      <ListAd />
      {groups.map((group, i) => (
        <View key={i}>
          {groups.length > 1 && (
            <ThemedText type="smallBold" style={{ paddingBottom: Spacing.one }}>
              {group.name}
            </ThemedText>
          )}
          <StandingTable group={group} followedIds={marked} onTeamPress={(id) => router.push({ pathname: '/team/[id]', params: { id: String(id), league: String(leagueId) } })} />
        </View>
      ))}
    </View>
  );
}
