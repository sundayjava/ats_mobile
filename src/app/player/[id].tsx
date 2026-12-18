import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Retry } from '@/components/match/h2h-tab';
import { MatchTabBar } from '@/components/match/match-tab-bar';
import { PlayerPhoto } from '@/components/match/player-photo';
import { AbsencesView, CareerView, StatsView, TransfersView, TrophiesView } from '@/components/player/views';
import { ThemedText } from '@/components/themed-text';
import { ZigzagBand, ZigzagHeader } from '@/components/zigzag-header';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { dateLabel, displayName } from '@/features/player/format';
import { usePlayer } from '@/features/player/usePlayer';
import { useTheme } from '@/hooks/use-theme';

const TABS = ['stats', 'alltime', 'transfers', 'trophies', 'injuries'] as const;
type Tab = (typeof TABS)[number];

/** A player: photo and facts, then Statistics, All-time, Transfers, Trophies and Injuries, as on the website. */
export default function PlayerScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id: raw } = useLocalSearchParams<{ id: string }>();
  const id = Number(raw);
  const { data, isPending, isError, error, refetch } = usePlayer(id);
  const [tab, setTab] = useState<Tab>('stats');
  const tabs = useMemo(() => TABS.map((key) => ({ key, label: t(`player.${key}`) })), [t]);

  const unavailable = isError && (error as { status?: number }).status === 404;
  const facts = data
    ? [data.position, data.nationality, data.age ? t('player.years', { count: data.age }) : null, data.number ? `#${data.number}` : null].filter(Boolean)
    : [];
  const body = data
    ? [
        data.birthDate ? t('player.born', { date: dateLabel(data.birthDate), place: [data.birthPlace, data.birthCountry].filter(Boolean).join(', ') }).replace(/ in $/, '') : null,
        [data.height, data.weight].filter(Boolean).join(' · ') || null,
      ].filter(Boolean)
    : [];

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
            {t('player.unavailable')}
          </ThemedText>
        ) : isError || !data ? (
          <Retry onPress={() => void refetch()} />
        ) : (
          <ScrollView showsHorizontalScrollIndicator={false} stickyHeaderIndices={[1]} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <ZigzagHeader style={styles.header}>
              <PlayerPhoto id={data.id} name={data.name} size={72} radius={36} />
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="subtitle" accessibilityRole="header" numberOfLines={2}>
                  {displayName(data.name, data.firstname)}
                </ThemedText>
                {facts.length > 0 && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {facts.join(' · ')}
                  </ThemedText>
                )}
                {body.map((line) => (
                  <ThemedText key={line} type="small" themeColor="textSecondary">
                    {line}
                  </ThemedText>
                ))}
              </View>
            </ZigzagHeader>

            <MatchTabBar tabs={tabs} selected={tab} onSelect={setTab} />

            <View style={styles.panel}>
              {tab === 'stats' && <StatsView id={id} />}
              {tab === 'alltime' && <CareerView id={id} />}
              {tab === 'transfers' && <TransfersView id={id} />}
              {tab === 'trophies' && <TrophiesView id={id} />}
              {tab === 'injuries' && <AbsencesView id={id} />}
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
