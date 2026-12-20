import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { LeagueTeams } from '@/components/league/teams-view';
import { LeagueStats } from '@/components/league/stats-view';
import { RoundsView } from '@/components/league/rounds-view';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { InjuriesTab } from '@/components/match/injuries-tab';
import { MatchTabBar } from '@/components/match/match-tab-bar';
import { TableTab } from '@/components/match/table-tab';
import { LeagueLogo } from '@/components/matches/league-logo';
import { ThemedText } from '@/components/themed-text';
import { ZigzagBand, ZigzagHeader } from '@/components/zigzag-header';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { useLeagueInjuries, useLeaguePage } from '@/features/league/useLeague';
import { useTheme } from '@/hooks/use-theme';

const TABS = ['fixtures', 'results', 'table', 'teams', 'stats', 'injuries'] as const;
type Tab = (typeof TABS)[number];

/** A competition: its badge and country, then Fixtures, Results, Table, Teams and (featured ones only) Statistics and Injuries, as on the website. */
export default function LeagueScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = Number(raw);
  const { data, isPending, isError, error, refetch } = useLeaguePage(id);
  const [tab, setTab] = useState<Tab>('fixtures');

  const tabs = useMemo(() => TABS.filter((k) => data?.featured || (k !== 'stats' && k !== 'injuries')).map((key) => ({ key, label: t(`league.${key}`) })), [t, data]);
  const shown = tabs.some((x) => x.key === tab) ? tab : 'fixtures';
  const injuries = useLeagueInjuries(id, shown === 'injuries' && !!data?.featured);
  const unavailable = isError && (error as { status?: number }).status === 404;

  return (
    <ThemedView style={styles.root}>
      <ZigzagBand />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} style={styles.barButton}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
        </View>
        {isPending ? (
          <Loading />
        ) : unavailable ? (
          <ThemedText themeColor="textSecondary" style={styles.message}>
            {t('league.unavailable')}
          </ThemedText>
        ) : isError || !data ? (
          <Retry onPress={() => void refetch()} />
        ) : (
          <ScrollView showsHorizontalScrollIndicator={false} stickyHeaderIndices={[1]} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <ZigzagHeader style={styles.header}>
              <LeagueLogo id={data.league.id} size={72} />
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="subtitle" accessibilityRole="header" numberOfLines={2}>
                  {data.league.name}
                </ThemedText>
                {data.league.country ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {data.league.country}
                  </ThemedText>
                ) : null}
              </View>
            </ZigzagHeader>

            <MatchTabBar tabs={tabs} selected={shown} onSelect={setTab} />

            <View style={styles.panel}>
              {(shown === 'fixtures' || shown === 'results') && <RoundsView key={shown} leagueId={id} kind={shown} />}
              {shown === 'table' && <TableTab leagueId={id} teamIds={[]} enabled />}
              {shown === 'teams' && <LeagueTeams leagueId={id} />}
              {shown === 'stats' && <LeagueStats leagueId={id} />}
              {shown === 'injuries' && (injuries.isPending ? <Loading /> : injuries.isError ? <Retry onPress={() => void injuries.refetch()} /> : <InjuriesTab injuries={injuries.data ?? []} />)}
              <ListAd />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two },
  barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: Spacing.six },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  panel: { padding: Spacing.three, gap: Spacing.three },
  message: { padding: Spacing.four, textAlign: 'center' },
});
