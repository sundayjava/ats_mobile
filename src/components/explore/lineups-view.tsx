import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Crest } from '@/components/matches/crest';
import { LeagueLogo } from '@/components/matches/league-logo';
import { ThemedText } from '@/components/themed-text';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { type LineupMatch, useLineups } from '@/features/lineups/useLineups';
import { useTheme } from '@/hooks/use-theme';

const kickoffTime = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

function Row({ match }: { match: LineupMatch }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${match.home.name} v ${match.away.name}`}
      onPress={() => router.push({ pathname: '/match/[id]', params: { id: String(match.fixtureId), tab: 'lineups' } })}
      style={[styles.row, { backgroundColor: theme.backgroundElement }]}>
      <View style={styles.league}>
        <LeagueLogo id={match.leagueId} size={16} />
        <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flex: 1 }}>
          {match.leagueName}
        </ThemedText>
        <ThemedText type="smallBold">{kickoffTime(match.kickoff)}</ThemedText>
      </View>
      <View style={styles.teams}>
        <View style={styles.team}>
          <Crest id={match.home.id} size={32} />
          <ThemedText type="small" numberOfLines={2} style={styles.name}>
            {match.home.name}
          </ThemedText>
        </View>
        <ThemedText type="smallBold" themeColor="textSecondary">
          v
        </ThemedText>
        <View style={styles.team}>
          <Crest id={match.away.id} size={32} />
          <ThemedText type="small" numberOfLines={2} style={styles.name}>
            {match.away.name}
          </ThemedText>
        </View>
      </View>
    </Pressable>
  );
}

/** The matches whose starting elevens are out. Choosing one opens that match on its Line-ups tab. */
export function LineupsView() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { data, isPending, isError, refetch } = useLineups();
  const [pulling, setPulling] = useState(false);

  return (
    <FlatList showsHorizontalScrollIndicator={false}
      data={data ?? []}
      keyExtractor={(m) => String(m.fixtureId)}
      renderItem={({ item }) => <Row match={item} />}
      ListFooterComponent={data && data.length > 0 ? <ListAd /> : undefined}
      ListEmptyComponent={
        isPending ? (
          <Loading />
        ) : isError ? (
          <View style={styles.center}>
            <ThemedText themeColor="textSecondary">{t('lineups.error')}</ThemedText>
            <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
              <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.notice, { backgroundColor: theme.backgroundElement }]}>
            <Icon name="users" size={26} color={theme.textSecondary} />
            <ThemedText type="small" style={styles.noticeText}>
              {t('lineups.none')}
            </ThemedText>
          </View>
        )
      }
      refreshControl={
        <RefreshControl
          refreshing={pulling}
          onRefresh={() => {
            setPulling(true);
            void refetch().finally(() => setPulling(false));
          }}
        />
      }
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.two, paddingBottom: BottomTabInset + Spacing.three },
  row: { borderRadius: 14, padding: Spacing.three, gap: Spacing.two },
  league: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  teams: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  team: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  name: { flex: 1 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, borderRadius: 20, paddingHorizontal: Spacing.three, paddingVertical: Spacing.four },
  noticeText: { flex: 1 },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
